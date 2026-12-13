// backyards.run v2. A fresh site. Only the race data is shared with v1.
const { raceCards } = require("./lib/race");

module.exports = function (config) {
	config.addPassthroughCopy({ "v2/src/css": "css", "v2/src/js": "js", "v2/src/assets": "assets" });
	config.addFilter("raceCards", (data, race) => raceCards(data, race));
	config.addFilter("faqLd", (faq) => faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })));
	// Races, newest first, each with its worked-out results.
	config.addFilter("raceList", (pages, raceData) => pages
		.map((p) => ({ url: p.url, race: p.data.race, r: raceCards(raceData[p.data.race.slug], p.data.race) }))
		.sort((a, b) => String(b.race.date).localeCompare(String(a.race.date))));
	// Home: runners across all races, and the longest win (sets the tile bar scale).
	config.addFilter("homeStats", (races) => ({ n: races.reduce((a, x) => a + x.r.runners.length, 0), max: Math.max(...races.map((x) => x.r.maxLoops)) }));
	config.addFilter("clock", (t) => { t = Math.round(t); return Math.floor(t / 60) + ":" + String(t % 60).padStart(2, "0"); });
	config.addFilter("one", (n) => Number(n).toFixed(1));
	return {
		dir: { input: "v2/src", output: "v2/_site", includes: "_includes", data: "_data" },
		templateFormats: ["njk"],
	};
};
