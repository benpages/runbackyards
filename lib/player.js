// Player card numbers for one runner, from every race we have published.
// Usual loop: the 3-minute window that holds the most of their loops, across all those races.
function usualWindow(laps) {
	const mins = laps.map((t) => Math.floor(t / 60));
	let best = null;
	for (let m = Math.min(...mins); m <= Math.max(...mins); m++) {
		const n = mins.filter((x) => x >= m && x <= m + 2).length;
		if (!best || n > best.n) best = { from: m, to: m + 2, n };
	}
	return best;
}

function playerStats(name, raceData, racePages) {
	const races = [];
	let laps = [];
	for (const p of racePages) {
		const race = p.data.race;
		const data = raceData[race.slug];
		const r = data && data.runners.find((x) => x.name === name);
		if (!r || !(r.laps || []).length) continue;
		const u = usualWindow(r.laps);
		races.push({ url: p.url, name: race.name, date: race.date, loops: r.loops, place: r.place, usual: `${u.from}–${u.to} min` });
		laps = laps.concat(r.laps);
	}
	if (!races.length) throw new Error(`Player ${name}: not found in any race file.`);
	races.sort((a, b) => String(b.date).localeCompare(String(a.date)));
	const u = usualWindow(laps);
	return {
		races,
		wins: races.filter((r) => r.place === 1).length,
		best: Math.max(...races.map((r) => r.loops)),
		usual: `${u.from}–${u.to} min`,
		steady: Math.round((u.n / laps.length) * 100),
	};
}

module.exports = { playerStats };
