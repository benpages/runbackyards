/**
 * Backyard race history for runners featured in a race page's winner section.
 * A race page shows the strip by setting `race.winnerHistory: <key>` in front matter.
 *
 * One entry per backyard ultra, oldest first. loops = loops COMPLETED (yards).
 * Sources per runner in `source`. Keep this to backyard ultras only.
 */

const runners = {
	"mark-dowdle": {
		name: "Mark Dowdle",
		source: "yardlore.com and UltraSignup, checked 22 Oct 2026",
		races: [
			{ date: "2021-04-30", race: "Wausa\u00adUltra", loops: 21, win: false },
			{ date: "2022-04-29", race: "Wausa\u00adUltra", loops: 20, win: false },
			{ date: "2022-06-04", race: "Last Runner Standing", loops: 22, win: false },
			{ date: "2024-05-03", race: "Wausa\u00adUltra", loops: 34, win: true },
			{ date: "2025-05-02", race: "Wausa\u00adUltra", loops: 38, win: true },
			// yardlore lists 64 and marks the race unofficial; Dowdle's own reel says 63.
			{ date: "2025-09-19", race: "Last Dot Standing", loops: 64, win: true },
			{ date: "2025-11-22", race: "Summit Trail", loops: 68, win: true },
			{ date: "2026-04-10", race: "Go One More", loops: 73, win: true, url: "/races/g1m-2026/" },
			{ date: "2026-05-01", race: "Wausa\u00adUltra", loops: 31, win: true },
			{ date: "2026-08-14", race: "Last Soul", loops: 94, win: true, url: "/races/last-soul-2026/" },
			{ date: "2026-10-17", race: "Big's", loops: 107, win: true },
		],
	},
	"kendall-picado-fallas": {
		name: "Kendall Picado Fallas",
		source:
			"multidayrunning.com and yardlore.com profiles, Delfino.cr (Jun 2025, Oct 2026, Dec 2026), Teletica (Oct 2026), checked 8 Dec 2026",
		races: [
			// yardlore only: 15 yards, 87th. Not on multidayrunning.
			{ date: "2024-10-05", race: "Sydney's", loops: 15, win: false },
			// 50 yards, 5th. Passed 200 miles here (KANE Footwear: youngest to do so, age 21).
			{ date: "2025-04-12", race: "Sydney's", loops: 50, win: false },
			// Stopped for lightning after 56 loops. Shared win with Kim Gottwald (Delfino.cr, KANE).
			{ date: "2025-05-24", race: "Go One More", loops: 56, win: true },
			{ date: "2025-10-18", race: "Big Tex", loops: 28, win: true },
			// Assist to Mark Dowdle (73).
			{ date: "2026-04-10", race: "Go One More", loops: 72, win: false, url: "/races/g1m-2026/" },
			// La Finca, Tarrazú: Costa Rica's race of the 2026 team world championship.
			{ date: "2026-10-17", race: "La Finca", loops: 25, win: true },
			{ date: "2026-12-05", race: "Longhorn", loops: 62, win: true },
		],
	},
};

// Precompute what the template needs, so the .njk stays logic-free.
for (const r of Object.values(runners)) {
	const max = Math.max(...r.races.map((x) => x.loops));
	let prevYear = null;
	r.races = r.races.map((x) => {
		const year = x.date.slice(0, 4);
		const out = { ...x, year, newYear: year !== prevYear, pct: Math.round((x.loops / max) * 100) };
		prevYear = year;
		return out;
	});
	r.wins = r.races.filter((x) => x.win).length;
	r.starts = r.races.length;
}

module.exports = runners;
