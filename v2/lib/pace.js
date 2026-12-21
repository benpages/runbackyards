// The pace answer: how fast the top 5 of each race ran their first 24 loops.
// Used by the pacing guide (src/_data/paceByRace.js).
// races: [{ url, race, r }], where r comes from raceCards.
function paceStats(races) {
	const list = races.map((x) => {
		const t = x.r.pacing.top.slice(0, 24);
		const avg = t.reduce((a, b) => a + b, 0) / t.length;
		return { url: x.url, name: x.race.name, avg, km: avg / x.race.loopKm, mi: avg / (x.race.loopKm / 1.609344) };
	}).sort((a, b) => a.avg - b.avg);
	// Under 4 races: the full range. From 4 on: the middle half, so one odd race doesn't stretch it.
	const q = (f) => list[Math.round(f * (list.length - 1))].avg;
	const lo = list.length < 4 ? list[0].avg : q(0.25);
	const hi = list.length < 4 ? list[list.length - 1].avg : q(0.75);
	return { list, lo: Math.floor(lo / 60), hi: Math.ceil(hi / 60) };
}

module.exports = { paceStats };
