// backyards.run v2. A fresh site. Only the race data is shared with v1.
const { raceCards } = require("./lib/race");
const { playerStats } = require("./lib/player");

module.exports = function (config) {
	// Runner pages are parked: kept in the repo, left out of the build.
	config.ignores.add("v2/src/athletes/**");
	config.ignores.add("v2/src/athletes-all.njk");
	// The site nav is one partial shared with v1: src/_includes/nav.njk. Let v2 templates include it.
	config.amendLibrary("njk", (env) => { for (const l of env.loaders) if (l.searchPaths) l.searchPaths.push(require("path").resolve("src/_includes")); });
	config.addPassthroughCopy({ "v2/src/css": "css", "v2/src/js": "js", "v2/src/assets": "assets" });
	// Every race page needs its committed snapshot. A missing one stops the build and names the race.
	const cards = (data, race) => {
		if (!data) throw new Error(`Race ${race.slug}: no results file. Add src/_data/raceData/${race.slug}.json (node scripts/snapshot-race.mjs ${race.slug}).`);
		return raceCards(data, race);
	};
	config.addFilter("raceCards", cards);
	config.addFilter("faqLd", (faq) => faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })));
	// Races, newest first, each with its worked-out results.
	config.addFilter("raceList", (pages, raceData) => pages
		.map((p) => ({ url: p.url, race: p.data.race, r: cards(raceData[p.data.race.slug], p.data.race) }))
		.sort((a, b) => String(b.race.date).localeCompare(String(a.race.date))));
	// Home: races grouped by year (newest six), and the pace answer that holds at any number of races.
	config.addFilter("homeStats", (races, show = 6) => {
		const years = [];
		for (const x of races.slice(0, show)) {
			const y = String(x.race.year);
			if (!years.length || years[years.length - 1].year !== y) years.push({ year: y, races: [] });
			years[years.length - 1].races.push(x);
		}
		const pace = races.map((x) => { const t = x.r.pacing.top.slice(0, 24); const avg = t.reduce((a, b) => a + b, 0) / t.length;
			return { x, avg, km: avg / x.race.loopKm, mi: avg / (x.race.loopKm / 1.609344) }; }).sort((a, b) => a.avg - b.avg);
		// Under 4 races: the full range. From 4 on: the middle half, so one odd race doesn't stretch it.
		const q = (f) => pace[Math.round(f * (pace.length - 1))].avg;
		const lo = pace.length < 4 ? pace[0].avg : q(0.25), hi = pace.length < 4 ? pace[pace.length - 1].avg : q(0.75);
		return { years, more: races.length > show, pace: pace.slice(0, 5), paceAll: pace, paceMore: pace.length > 5, lo: Math.floor(lo / 60), hi: Math.ceil(hi / 60) };
	});
	config.addFilter("clock", (t) => { t = Math.round(t); return Math.floor(t / 60) + ":" + String(t % 60).padStart(2, "0"); });
	config.addFilter("playerStats", (name, raceData, pages) => playerStats(name, raceData, pages));
	config.addFilter("one", (n) => Number(n).toFixed(1));
	return {
		dir: { input: "v2/src", output: "v2/_site", includes: "_includes", data: "_data" },
		templateFormats: ["njk"],
	};
};
