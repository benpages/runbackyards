#!/usr/bin/env node
/**
 * Longhorn Last Stand 2026: lap splits fetcher
 *
 * Writes src/_data/raceData/longhorn-last-stand-2026-results.json, the standard race
 * data file that every template race page reads (see lib/race.js for the shape).
 *
 * Where the data comes from (checked on 8 Dec 2026):
 *
 *   Runners   https://longhornlaststand.com/
 *     The race's own live lap board. The page embeds every entrant as JSON in
 *     <script id="lls-data">: { race, runners: [{ id, bib, name, town, rookie, bio }] }.
 *     There is no gender field.
 *
 *   Laps      https://longhornlaststand.com/api/results.php
 *     { updated, laps: { <runner id>: [seconds…] }, stops: { <runner id>: { y, why } } }
 *     laps = one time per COMPLETED loop, loop 1 first.
 *     stops.y = the loop the runner's race ended on. why = RTC (did not start
 *     that loop), INC (started it, did not finish), OVER (finished over the hour).
 *     RTC on loop 1 = did not start the race. Those runners are not starters.
 *
 *   Gender    https://ultrasignup.com/service/events.svc/results/65856/1/json
 *     The UltraSignup results, which carry gender. On 8 Dec 2026 this was still
 *     an empty list. When it fills, re-run this script and the page gets its
 *     women and men section.
 *
 * Known problems in the lap board (8 Dec 2026), fixed or flagged below:
 *   1. The board stopped updating at 7:55 pm on Dec 7 with Picado Fallas and
 *      Linder both on 61 loops. Delfino.cr (8 Dec 2026) reports Picado Fallas
 *      completed 62 loops (258.33 mi) and outlasted Linder. So the winner gets
 *      62 loops here, with no time for loop 62 (it was never published).
 *   2. Six runners have an INC stop on loop N but also N lap times. INC means
 *      loop N was not finished, and each of those last "laps" is far faster than
 *      the loops before it (a partial loop). They get N - 1 loops here.
 *   3. Four runners (Picado Fallas, Gibbons Blaze, Ervin, Rios) show the exact
 *      same time on loops 43 to 48. Kept as published, flagged in meta.notes.
 *
 * Run it with:   node scripts/fetch-longhorn-2026.mjs
 */

import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "src", "_data", "raceData", "longhorn-last-stand-2026-results.json");
const CACHE = path.join(ROOT, ".cache");

const BOARD = "https://longhornlaststand.com/";
const RESULTS = "https://longhornlaststand.com/api/results.php";
const ULTRASIGNUP = "https://ultrasignup.com/service/events.svc/results/65856/1/json";

// Facts from outside the lap board. Each one names its source.
const WINNER_ID = "b33"; // Kendall Picado Fallas, bib 027
const WINNER_LOOPS = 62; // Delfino.cr, 8 Dec 2026: "completó 62 vueltas", 258.33 millas

const UA =
	"Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 " +
	"(KHTML, like Gecko) Chrome/127.0 Safari/537.36";

const log = (msg = "") => process.stdout.write(`${msg}\n`);

async function get(url) {
	const res = await fetch(url, { headers: { "User-Agent": UA }, cache: "no-store" });
	if (!res.ok) throw new Error(`${url} -> HTTP ${res.status}`);
	return res.text();
}

function clock(totalSeconds) {
	const h = Math.floor(totalSeconds / 3600);
	const m = Math.floor((totalSeconds % 3600) / 60);
	const s = totalSeconds % 60;
	const pad = (n) => String(n).padStart(2, "0");
	return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

function genderOf(value) {
	const s = String(value || "").trim().toUpperCase();
	return s === "F" || s === "M" ? s : s ? "X" : null;
}

async function main() {
	await mkdir(CACHE, { recursive: true });

	log("Fetching the lap board…");
	const html = await get(BOARD);
	const tag = html.match(/<script[^>]*id="lls-data"[^>]*>([\s\S]*?)<\/script>/);
	if (!tag) throw new Error("No lls-data block on the lap board page");
	const board = JSON.parse(tag[1]);
	const results = JSON.parse(await get(RESULTS));
	await writeFile(path.join(CACHE, "longhorn-2026-board.json"), JSON.stringify(board));
	await writeFile(path.join(CACHE, "longhorn-2026-results.json"), JSON.stringify(results));

	log("Fetching UltraSignup results for gender…");
	let usu = [];
	try {
		usu = JSON.parse(await get(ULTRASIGNUP));
	} catch (err) {
		log(`  (UltraSignup not read: ${err.message})`);
	}
	const sexByName = new Map(
		(Array.isArray(usu) ? usu : []).map((p) => [`${p.firstname} ${p.lastname}`.toLowerCase(), genderOf(p.gender)]),
	);

	const fixedInc = [];
	const dns = [];
	const runners = [];
	for (const r of board.runners) {
		let laps = (results.laps && results.laps[r.id]) || [];
		const stop = (results.stops && results.stops[r.id]) || null;
		if (stop && stop.y === 1 && stop.why === "RTC") {
			dns.push(r.name);
			continue;
		}
		let loops = laps.length;
		if (stop && stop.why === "INC" && laps.length >= stop.y) {
			// Problem 2: INC on loop N means loop N was not completed.
			fixedInc.push(`${r.name} (bib ${r.bib}): ${laps.length} -> ${stop.y - 1}`);
			laps = laps.slice(0, stop.y - 1);
			loops = laps.length;
		}
		let time = laps.length ? clock(laps.reduce((a, b) => a + b, 0)) : null;
		if (r.id === WINNER_ID) {
			// Problem 1: loop 62 is not on the board. Count it, but no time for it.
			loops = WINNER_LOOPS;
			time = null;
		}
		runners.push({
			place: null,
			bib: r.bib,
			name: r.name,
			sex: sexByName.get(r.name.toLowerCase()) || null,
			nation: null,
			loops,
			time,
			status: stop ? stop.why : r.id === WINNER_ID ? "WIN" : null,
			laps,
		});
	}

	// Place: winner first, then loops completed. No official order exists yet,
	// so runners on the same loop count share a place (1, 2, 3, 3, 5…).
	runners.sort((a, b) => b.loops - a.loops || Number(a.bib) - Number(b.bib));
	runners.forEach((r, i) => {
		const prev = runners[i - 1];
		r.place = prev && prev.loops === r.loops ? prev.place : i + 1;
	});

	const repeated = runners
		.filter((r) => r.laps.length >= 48 && new Set(r.laps.slice(42, 48)).size === 1)
		.map((r) => r.name);

	await writeFile(
		OUT,
		`${JSON.stringify(
			{
				meta: {
					event: "Longhorn Last Stand 2026",
					source: RESULTS,
					runnersSource: BOARD,
					genderSource: sexByName.size ? ULTRASIGNUP : "none published yet",
					boardUpdated: results.updated,
					fetchedAt: new Date().toISOString(),
					dns,
					notes:
						"place = loops completed, shared on ties (no official order yet). loops = loops completed. " +
						"time = sum of completed loop times. laps = seconds for each completed loop, loop 1 first. " +
						`Winner's loop ${WINNER_LOOPS} is from Delfino.cr (8 Dec 2026); the lap board stops at 61. ` +
						`INC fixes: ${fixedInc.join("; ") || "none"}. ` +
						`Same time on loops 43 to 48 (as published): ${repeated.join(", ") || "none"}.`,
				},
				runners,
			},
			null,
			"\t",
		)}\n`,
	);

	const count = (pred) => runners.filter(pred).length;
	const top = runners.filter((r) => r.loops === runners[0].loops);
	log(`\nWrote ${path.relative(ROOT, OUT)}`);
	log(`  Lap board updated ${results.updated}`);
	log(`  ${board.runners.length} entrants, ${dns.length} did not start, ${runners.length} starters`);
	log(`  INC fixes: ${fixedInc.length ? fixedInc.join("; ") : "none"}`);
	log(`  Same time on loops 43 to 48: ${repeated.join(", ") || "none"}`);
	log("\nChecks");
	log(`  ${board.runners.length === 123 ? "PASS" : "FAIL"}  123 entrants (sold-out field)`);
	log(`  ${top.length === 1 && top[0].name === "Kendall Picado Fallas" ? "PASS" : "FAIL"}  one winner: ${top.map((r) => r.name).join(", ")}, ${runners[0].loops} loops`);
	log(`  ${runners[1].loops === WINNER_LOOPS - 1 ? "PASS" : "FAIL"}  runner-up ${runners[1].name} on ${runners[1].loops} loops`);
	log(`  ${runners.every((r) => r.place) ? "PASS" : "FAIL"}  every runner has a place`);
	log(`  ${runners.every((r) => r === runners[0] || r.laps.length === r.loops) ? "PASS" : "FAIL"}  lap count = loops for every runner but the winner`);
	log(`  ${runners.every((r) => r.laps.every((s) => s > 0 && s < 3600)) ? "PASS" : "FAIL"}  every lap is under the hour`);
	log(`  ${new Set(runners.map((r) => r.name)).size === runners.length ? "PASS" : "FAIL"}  no duplicate names`);
	log(`  ${sexByName.size ? "PASS" : "WAIT"}  gender: ${sexByName.size ? `${count((r) => r.sex === "F")} women, ${count((r) => r.sex === "M")} men, ${count((r) => !r.sex)} unknown` : "UltraSignup results not published yet"}`);
}

main().catch((err) => {
	console.error(err);
	process.exit(1);
});
