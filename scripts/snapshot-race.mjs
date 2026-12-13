#!/usr/bin/env node
/**
 * Snapshot one race's results from raceresult.com into the repo.
 *
 *   node scripts/snapshot-race.mjs <slug>        e.g. g1m-2026
 *
 * Writes src/_data/raceData/<slug>.json. Pages read only these committed
 * files, never a live link at build time. Re-run a race by hand only while
 * it is live or just finished.
 *
 * raceresult moves events between servers and retires old list names, so
 * nothing here is hard-coded but the event id and the names of the lists:
 * the server and key come from the event's own config each run.
 *   Results list  /<event>/results/list            (place, name, loops)
 *   Laps          /<event>/<detailsTab>/view?pid=  (one runner's loop times)
 */
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

// One entry per race. cols: positions in the Results list rows. lap: position of the loop time in a lap row.
const RACES = {
	"sydney-2026-apr": {
		event: "Sydney's Backyard Ultra 2026 (April)", id: "392622", list: "Results", contest: "0",
		details: "details1", lapList: "Laps", lap: 9,
		cols: { bib: 0, pid: 1, status: 4, flag: 5, name: 7, loops: 10, time: 11 },
		gender: { filters: 3, at: 0, women: "Women", men: "Men" },
	},
	"g1m-2026": {
		event: "BPN Go One More Ultra 2026", id: "390956", list: "Lists|Final", contest: "1",
		details: "details1", lapList: "Lists|Detail List", lap: 5,
		cols: { bib: 0, pid: 1, status: 2, flag: 3, name: 4, loops: 6, time: 8 },
	},
};

const UA = "Mozilla/5.0 (compatible; backyards.run results snapshot)";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function get(url, tries = 3) {
	for (let i = 1; ; i++) {
		try {
			const res = await fetch(url, { headers: { "User-Agent": UA, Accept: "*/*" } });
			if (!res.ok) throw new Error(`HTTP ${res.status}`);
			return res;
		} catch (e) {
			if (i >= tries) throw new Error(`${e.message} fetching ${url}`);
			await sleep(1000 * i);
		}
	}
}
const json = async (url) => JSON.parse(await (await get(url)).text());

// The runner view is a server-sent event stream. Read the first update, then hang up.
async function view(url) {
	const res = await get(url);
	const reader = res.body.getReader(), dec = new TextDecoder();
	let buf = "";
	try {
		for (;;) {
			const { value, done } = await reader.read();
			if (done) break;
			buf += dec.decode(value, { stream: true });
			const m = buf.match(/\ndata: (.*)\n/);
			if (m) return JSON.parse(m[1]);
		}
	} finally { reader.cancel().catch(() => {}); }
	throw new Error(`no data from ${url}`);
}

const secs = (t) => {
	if (!t) return null;
	const p = String(t).trim().split(":").map(Number);
	if (p.some(Number.isNaN)) return null;
	return p.length === 3 ? p[0] * 3600 + p[1] * 60 + p[2] : p.length === 2 ? p[0] * 60 + p[1] : null;
};
// "57h 58m 40s" or "64:49:05" to "57:58:40"
const hms = (t) => {
	const m = String(t).match(/(\d+)h\s*(\d+)m\s*(\d+)s/);
	if (m) return `${m[1]}:${m[2].padStart(2, "0")}:${m[3].padStart(2, "0")}`;
	return String(t).trim();
};
const title = (s) => s.toLowerCase().replace(/(^|[\s'-])(\p{L})/gu, (a, b, c) => b + c.toUpperCase());
// "Tim KACPRZAK (530)" or "136 - Dowdle, Mark" to "Tim Kacprzak" / "Mark Dowdle"
function cleanName(raw) {
	let s = String(raw).replace(/\s*\(\d+\)\s*$/, "").replace(/^\d+\s*-\s*/, "").trim();
	if (s.includes(",")) { const [last, first] = s.split(",").map((x) => x.trim()); s = `${first} ${last}`; }
	return s.split(/\s+/).map((w) => (w === w.toUpperCase() && w.length > 1 ? title(w) : w)).join(" ");
}
// Flags come as two-letter codes; the other race files use three letters (AUS, GBR).
const ISO3 = { AD:"AND",AE:"ARE",AM:"ARM",AR:"ARG",AT:"AUT",AU:"AUS",BE:"BEL",BG:"BGR",BR:"BRA",CA:"CAN",CH:"CHE",CL:"CHL",CN:"CHN",CO:"COL",CR:"CRI",CZ:"CZE",DE:"DEU",DK:"DNK",EE:"EST",ES:"ESP",FI:"FIN",FR:"FRA",GB:"GBR",GR:"GRC",HK:"HKG",HR:"HRV",HU:"HUN",ID:"IDN",IE:"IRL",IL:"ISR",IN:"IND",IS:"ISL",IT:"ITA",JP:"JPN",KR:"KOR",LT:"LTU",LU:"LUX",LV:"LVA",MX:"MEX",MY:"MYS",NL:"NLD",NO:"NOR",NP:"NPL",NZ:"NZL",PH:"PHL",PK:"PAK",PL:"POL",PT:"PRT",RO:"ROU",RS:"SRB",SE:"SWE",SG:"SGP",SI:"SVN",SK:"SVK",SV:"SLV",TH:"THA",TO:"TON",TW:"TWN",UA:"UKR",US:"USA",VE:"VEN",WS:"WSM",ZA:"ZAF" };
const nationOf = (flag) => { const m = String(flag).match(/flags\/([A-Z]{2})\./); return m ? ISO3[m[1]] || m[1] : ""; };
const rows = (data) => (Array.isArray(data) ? data : Object.values(data || {}).flatMap(rows));

async function main() {
	const slug = process.argv[2], race = RACES[slug];
	if (!race) throw new Error(`Unknown race "${slug}". Known: ${Object.keys(RACES).join(", ")}`);

	const cfg = await json(`https://my.raceresult.com/${race.id}/results/config?lang=en`);
	const host = `https://${cfg.server || "my.raceresult.com"}`, key = cfg.key;
	const listUrl = (f) => `${host}/${race.id}/results/list?` + new URLSearchParams({
		key, listname: race.list, page: "results", contest: race.contest, r: "all", l: "0", ...(f ? { f } : {}) });

	const all = rows((await json(listUrl())).data);
	if (!all.length) throw new Error(`${slug}: the results list came back empty (${listUrl()})`);

	// Gender comes from the list's own filter where the timer has one.
	const sexOf = new Map();
	if (race.gender) {
		for (const [label, sex] of [[race.gender.women, "F"], [race.gender.men, "M"]]) {
			const f = Array.from({ length: race.gender.filters }, (_, i) => (i === race.gender.at ? label : "")).join("\f");
			for (const r of rows((await json(listUrl(f))).data)) sexOf.set(r[race.cols.pid], sex);
		}
	}

	const c = race.cols, runners = [];
	let done = 0;
	const queue = all.filter((r) => Number(r[c.loops]) > 0);
	async function worker() {
		for (let r; (r = queue.shift()); ) {
			const v = await view(`${host}/${race.id}/${race.details}/view?pid=${r[c.pid]}&lang=en&mid=0`);
			const list = v.Data?.Data?.Lists?.[race.lapList];
			const laps = rows(list?.Data).map((x) => secs(x[race.lap])).filter((s) => s != null && s > 0);
			runners.push({
				pid: r[c.pid], bib: String(r[c.bib]), name: cleanName(r[c.name]), sex: sexOf.get(r[c.pid]) || "",
				nation: nationOf(r[c.flag]), loops: Number(r[c.loops]), time: hms(r[c.time]), status: String(r[c.status]).trim(), laps,
			});
			if (++done % 50 === 0) process.stdout.write(`  ${done} runners\n`);
		}
	}
	await Promise.all(Array.from({ length: 6 }, worker));

	// Official order: most loops first, then the list's own order.
	const order = new Map(all.map((r, i) => [r[c.pid], i]));
	runners.sort((a, b) => b.loops - a.loops || order.get(a.pid) - order.get(b.pid));
	runners.forEach((r, i) => { r.place = i + 1; delete r.pid; });

	const short = runners.filter((r) => r.laps.length < r.loops);
	if (!runners.length || runners.every((r) => !r.laps.length)) throw new Error(`${slug}: no loop times came back`);

	const out = {
		meta: {
			event: race.event, eventId: race.id, source: `${host}/${race.id}/results`, fetchedAt: new Date().toISOString(),
			notes: "place = finishing order. loops = loops completed. time = official time on course. laps = seconds for each loop with a time, loop 1 first. sex: F women, M men, blank if the timer gives none.",
			runnersMissingLaps: short.length,
		},
		runners: runners.map(({ place, bib, name, sex, nation, loops, time, status, laps }) => ({ place, bib, name, sex, nation, loops, time, status, laps })),
	};
	const file = path.join(ROOT, "src", "_data", "raceData", `${slug}.json`);
	await writeFile(file, JSON.stringify(out, null, "\t") + "\n");
	console.log(`${slug}: ${runners.length} runners, winner ${runners[0].name} (${runners[0].loops}), ${short.length} with fewer loop times than loops. Wrote ${path.relative(ROOT, file)}`);
}

main().catch((e) => { console.error(`Snapshot failed: ${e.message}`); process.exit(1); });
