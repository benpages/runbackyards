// Country codes as runners know them from results boards (GER, NED, SUI), not ISO (DEU, NLD, CHE).
const IOC = { DEU: "GER", NLD: "NED", CHE: "SUI", DNK: "DEN", PRT: "POR", GRC: "GRE", HRV: "CRO", SVN: "SLO", LVA: "LAT", BGR: "BUL", ZAF: "RSA", CHL: "CHI", URY: "URU", PRY: "PAR", MYS: "MAS", IDN: "INA", PHL: "PHI", VNM: "VIE", IRN: "IRI", SAU: "KSA", ARE: "UAE", NPL: "NEP", LKA: "SRI", MNG: "MGL", CRI: "CRC", GTM: "GUA", HND: "HON", SLV: "ESA", KWT: "KUW", LBN: "LIB", OMN: "OMA", TWN: "TPE", PRI: "PUR", ZWE: "ZIM", ZMB: "ZAM", MDG: "MAD", NGA: "NGR", DZA: "ALG", TZA: "TAN", BHS: "BAH" };
const country = (c) => (c ? IOC[c] || c : c);

// "47:35" from seconds.
const clock = (t) => { t = Math.round(t); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`; };

// Fight card stats for one runner. Loops are timed in seconds; the clock gives 3600 per loop.
function tape(r, info = {}) {
	const laps = r.laps || [];
	if (!laps.length) return null;
	// Usual loop: the 3-minute window (e.g. 54-56 min) that holds the most loops.
	const mins = laps.map((t) => Math.floor(t / 60));
	let usual = null;
	for (let m = Math.min(...mins); m <= Math.max(...mins); m++) {
		const n = mins.filter((x) => x >= m && x <= m + 2).length;
		if (!usual || n > usual.n) usual = { from: m, to: m + 2, n };
	}
	const fast = Math.min(...laps);
	const slow = Math.max(...laps);
	const close = laps.map((t, i) => (t > 3570 ? i + 1 : 0)).filter(Boolean);
	const [first, ...rest] = r.name.split(" ");
	return {
		first,
		last: rest.join(" "),
		loops: r.loops,
		age: info.age,
		nation: country(info.nation || r.nation),
		ig: info.ig,
		fb: info.fb,
		photo: info.photo,
		firstBackyard: info.firstBackyard,
		fast: { time: clock(fast), loop: laps.indexOf(fast) + 1 },
		slow: { time: clock(slow), loop: laps.indexOf(slow) + 1 },
		usual: `${usual.from}–${usual.to} min`,
		close,
	};
}

// Everything a race page prints is worked out here, from the race data file.
const MI_PER_KM = 1 / 1.609344;

function raceCards(data, race) {
	// A race page without good data stops the build and names the race.
	const file = `src/_data/raceData/${race.slug}.json`;
	if (!data) throw new Error(`Race ${race.slug}: no results file. Add ${file} (node scripts/snapshot-race.mjs ${race.slug}).`);
	if (!Array.isArray(data.runners) || !data.runners.length) throw new Error(`Race ${race.slug}: no runners in ${file}`);
	if (!data.runners.some((r) => Array.isArray(r.laps) && r.laps.length)) throw new Error(`Race ${race.slug}: no loop times in ${file}`);
	const loopMi = race.loopKm * MI_PER_KM;
	const miles = (loops) => loops * loopMi;
	const runners = [...data.runners].sort((a, b) => a.place - b.place);

	const winner = runners[0];
	const assist = runners[1] && runners[1].loops === winner.loops - 1 ? runners[1] : null;
	// Some timers publish no gender. Then the race page names the last woman standing in front matter (lastWoman: "Name").
	const lastWoman = runners.find((r) => r.sex === "F") || (race && race.lastWoman && runners.find((r) => r.name === race.lastWoman)) || null;

	// Everyone but the winner stopped. "loops" is loops completed.
	const stops = runners.filter((r) => r !== winner);
	const firstStop = Math.min(...stops.map((r) => r.loops));

	// One row per day of the race (24 loops), with who stopped that day.
	const days = [];
	for (let d = 0; d * 24 < winner.loops; d++) {
		const from = d * 24 + 1;
		const to = Math.min((d + 1) * 24, winner.loops);
		days.push({
			day: d + 1,
			from,
			to,
			cells: Array.from({ length: 24 }, (_, i) => {
				const loop = from + i;
				if (loop > winner.loops) return "off";
				if (loop === winner.loops) return "win";
				return stops.some((r) => r.loops === loop) ? "hit" : "";
			}),
			stops: stops.filter((r) => r.loops >= from && r.loops <= to).sort((a, b) => a.loops - b.loops),
		});
	}

	const info = race.athletes || {};
	const slug = (n) => n.toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

	// Loops where two or more runners stopped, most first. Empty when every stop was alone.
	const byLoop = {};
	stops.forEach((r) => (byLoop[r.loops] = (byLoop[r.loops] || []).concat(r)));
	const busyLoops = Object.entries(byLoop)
		.filter(([, rs]) => rs.length > 1)
		.map(([loop, rs]) => ({ loop: +loop, n: rs.length, miles: miles(+loop), names: rs.map((r) => r.name) }))
		.sort((a, b) => b.n - a.n || a.loop - b.loop)
		.slice(0, 5);

	// The last two: loops they both finished after third place stopped.
	const third = runners[2];
	const lastTwo = runners[1] && third ? { a: winner, b: runners[1], loops: runners[1].loops - third.loops } : null;

	// Youngest and oldest, from ages we know.
	const aged = runners.filter((r) => info[r.name] && info[r.name].age).map((r) => ({ ...r, age: info[r.name].age }));
	const youngest = aged.length > 1 ? aged.reduce((a, b) => (b.age < a.age ? b : a)) : null;
	const oldest = aged.length > 1 ? aged.reduce((a, b) => (b.age > a.age ? b : a)) : null;

	// Pacing: every runner's loop times, plus the top 5 average for each loop.
	const top = runners.slice(0, 5);
	const topAvg = Array.from({ length: winner.loops }, (_, i) => {
		const t = top.map((r) => (r.laps || [])[i]).filter(Boolean);
		return t.length ? Math.round(t.reduce((a, b) => a + b, 0) / t.length) : null;
	});
	const pacing = { unit: race.units || "mi", loopKm: race.loopKm, top: topAvg, runners: runners.map((r) => ({ name: r.name, place: r.place, laps: r.laps || [] })) };

	// Distance in the race's own unit (km for most of the world, miles in the US).
	const unit = race.units || "mi";
	const dist = (loops) => (unit === "km" ? loops * race.loopKm : miles(loops));

	// Stops per loop, for the whole race, and the five loops with the most stops.
	const hist = Array.from({ length: winner.loops }, (_, i) => ({ loop: i + 1, n: (byLoop[i + 1] || []).length }));
	const histMax = Math.max(5, ...hist.map((h) => h.n));
	const topStops = hist.filter((h) => h.n > 1).sort((a, b) => b.n - a.n || a.loop - b.loop).slice(0, 5).map((h) => ({ ...h, dist: dist(h.loop) }));
	// Every dark bar gets its count. Labels of close bars are lifted so they never overlap.
	const lift = {};
	const step = histMax * 0.1;
	const placed = [];
	[...topStops].sort((a, b) => a.loop - b.loop).forEach((h) => {
		let y = Math.max(...hist.filter((x) => Math.abs(x.loop - h.loop) <= 1).map((x) => x.n));
		let moved = true;
		while (moved) {
			moved = false;
			for (const p of placed) if (Math.abs(p.loop - h.loop) <= 3 && Math.abs(p.y - y) < step) { y = p.y + step * 1.001; moved = true; }
		}
		placed.push({ loop: h.loop, y });
		lift[h.loop] = (y - h.n) / histMax;
	});
	const topSet = new Set(topStops.map((h) => h.loop));

	// Pacing: open on the runner who came out hottest against the top 5 over the first 6 loops.
	const first6 = (laps) => laps.slice(0, 6).reduce((a, b) => a + b, 0) / Math.min(6, laps.length);
	const topFirst6 = first6(topAvg);
	const hot = runners.slice(5).filter((r) => (r.laps || []).length >= Math.min(24, Math.floor(winner.loops / 2))).sort((a, b) => first6(a.laps) - first6(b.laps))[0];

	// The DNF chart's headline: the loop with the most DNFs, named by a known distance when it lands on one.
	const N = runners.length;
	const named = [
		{ name: "Marathon", km: 42.195 },
		{ name: "50 mi", km: 80.4672 },
		{ name: "100 km", km: 100 },
		{ name: "100 mi", km: 160.9344 },
	];
	// Milestone labels go on the first row where they don't hit the label before them (phone width, 12 px text).
	const rowEnd = [];
	const milestones = named.filter((m) => m.km / race.loopKm <= winner.loops).map((m) => {
		const at = m.km / race.loopKm / winner.loops;
		const w = (m.name.length * 7 + 12) / 340;
		let row = rowEnd.findIndex((end) => end < at);
		if (row < 0) row = rowEnd.length;
		rowEnd[row] = at + w;
		return { ...m, at, row };
	});
	const near = (loop) => named.find((m) => Math.abs(loop * race.loopKm - m.km) <= race.loopKm / 2 && loop * race.loopKm >= m.km);
	let dnfHead;
	if (topStops.length) {
		const b = topStops[0];
		const m = near(b.loop);
		dnfHead = `${b.n} DNFed at ${m ? m.name.replace("Marathon", "the marathon") : "loop " + b.loop}.`;
	} else dnfHead = `First DNF came on loop ${firstStop}.`;
	// Small fields where no loop has two DNFs: count DNFs per day (24 loops) instead.
	let dayHist = null;
	if (!topStops.length) {
		dayHist = Array.from({ length: Math.ceil(winner.loops / 24) }, (_, i) => ({ day: i + 1, from: i * 24 + 1, to: Math.min(winner.loops, i * 24 + 24), n: 0 }));
		runners.forEach((r) => { if (r !== winner && r.loops > 0) dayHist[Math.min(dayHist.length - 1, Math.floor((r.loops - 1) / 24))].n++; });
		const peak = dayHist.reduce((a, b) => (b.n > a.n ? b : a));
		peak.big = true;
		dayHist.max = peak.n;
		dnfHead = `Most DNFs came on day ${peak.day}.`;
	}

	// Targets for the reader: the loop that beats half the field, and the loop that puts you in the top 10%.
	let targets = null;
	if (N >= 50) {
		let half = 1, top10 = 1;
		while (runners.filter((r) => r.loops < half).length < N / 2) half++;
		while (runners.filter((r) => r.loops >= top10).length > N * 0.1) top10++;
		targets = { half, top10 };
	}

	// FAQ for search, most useful first. Answers come straight from the data.
	const one = (n) => n.toFixed(1);
	const alias = race.aliases && race.aliases.length ? ` (also called ${race.aliases.join(" or ")})` : "";
	const faq = [];
	faq.push({ q: `Who won ${race.name}?`, a: `${winner.name} won with ${winner.loops} loops, ${one(dist(winner.loops))} ${unit}.` });
	if (runners[1]) faq.push({ q: `Who came second and third?`, a: `${runners[1].name} was ${assist ? "the assist" : "second"} with ${runners[1].loops} loops.${runners[2] ? ` ${runners[2].name} was third with ${runners[2].loops} loops.` : ""}` });
	if (lastWoman && lastWoman !== winner) faq.push({ q: `Who was the last woman standing?`, a: `${lastWoman.name}, with ${lastWoman.loops} loops.` });
	faq.push({ q: `How many runners started?`, a: `${runners.length}.` });
	faq.push({ q: `How long was the loop at ${race.name}?`, a: `${race.loopKm} km (${loopMi.toFixed(3)} miles).` });
	if (race.firstLoop) faq.push({ q: `When did the first loop start?`, a: `${race.firstLoop} on ${race.dateLabel}${race.year ? ", " + race.year : ""}.` });
	if (race.place) faq.push({ q: `Where is ${race.name} held?`, a: `${race.place}.${race.aliases && race.aliases.length ? ` It's also called ${race.aliases.join(" or ")}.` : ""}` });

	const meta = `${race.name} results${alias}: ${winner.name} won with ${winner.loops} loops (${one(dist(winner.loops))} ${unit}).${assist ? ` ${assist.name} was the assist.` : ""} ${runners.length} runners.`;

	const facts = {
		runners: runners.length,
		firstLoop: race.firstLoop,
		loopKm: race.loopKm,
		loopMi: loopMi,
		loopsRun: runners.reduce((a, r) => a + r.loops, 0),
		timer: race.timer,
	};

	return {
		unit,
		dist,
		hist,
		histMax,
		topStops,
		topSet,
		lift,
		hot: hot ? hot.name : runners[0].name,
		facts,
		faq,
		meta,
		dnfHead,
		milestones,
		milestoneRows: rowEnd.length,
		targets,
		top: runners.slice(0, 15).map((r) => ({ ...r, d: dist(r.loops), role: r === winner ? "winner" : r === lastWoman ? "lastWoman" : r === assist ? "assist" : "" })),
		slug,
		busyLoops,
		lastTwo,
		youngest,
		oldest,
		pacing,
		tapeWinner: tape(winner, info[winner.name]),
		tapeWoman: lastWoman && lastWoman !== winner ? tape(lastWoman, info[lastWoman.name]) : null,
		loopMi,
		runners: runners.map((r) => ({
			...r,
			miles: miles(r.loops),
			role: r === winner ? "winner" : r === lastWoman ? "lastWoman" : r === assist ? "assist" : "",
		})),
		winner: { ...winner, miles: miles(winner.loops) },
		assist,
		lastWoman,
		maxLoops: winner.loops,
		firstStop,
		firstStopMiles: miles(firstStop),
		days,
		dayHist,
		starters: runners.length,
	};
}

// Races, newest first, each with its worked-out results. pages: collections.race.
function raceList(pages, raceData) {
	return pages
		.map((p) => ({ url: p.url, race: p.data.race, r: raceCards(raceData[p.data.race.slug], p.data.race) }))
		.sort((a, b) => String(b.race.date).localeCompare(String(a.race.date)));
}

// The raceList, grouped by year.
function racesByYear(races) {
	const years = [];
	for (const x of races) {
		const y = String(x.race.year);
		if (!years.length || years[years.length - 1].year !== y) years.push({ year: y, races: [] });
		years[years.length - 1].races.push(x);
	}
	return years;
}

// Races as rows for the shared link list.
const raceLinks = (races) => races.map(({ url, race, r }) => ({
	url, title: race.name, text: `${race.place} · ${race.dateLabel}`,
	more: `${r.winner.name}, ${r.winner.loops} loops · ${r.runners.length} runners`,
}));

// What the pacing tool needs to list the races: newest first, labels and start hour from the race pages.
function paceToolRaces(races) {
	return races.map(({ race }) => {
		const [h, ampm] = String(race.firstLoop || "").split(" ");
		return { id: race.slug, label: race.name, dataUrl: `/races/${race.slug}/laps.json`, startHour: h ? (Number(h) % 12) + (ampm === "pm" ? 12 : 0) : undefined };
	});
}

// The compact lap file the charts read. Names are "Last First".
function lapFile(data) {
	return {
		runners: data.runners.map((r) => {
			const parts = r.name.trim().split(/\s+/);
			return {
				n: parts.length > 1 ? `${parts[parts.length - 1]} ${parts.slice(0, -1).join(" ")}` : r.name,
				t: r.loops,
				l: r.laps.map(clock),
			};
		}),
	};
}

module.exports = { raceCards, raceList, racesByYear, raceLinks, paceToolRaces, lapFile, clock };
