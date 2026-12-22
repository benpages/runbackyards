// backyards.run: one build. Pages in src/, shared pieces in src/_includes/, numbers worked out in lib/.
const fs = require("fs");
const { raceCards, raceList, racesByYear, raceLinks, paceToolRaces, lapFile, clock } = require("./lib/race");
const { paceStats } = require("./lib/pace");
const { playerStats } = require("./lib/player");

module.exports = function (eleventyConfig) {
	// Start each build with an empty public/, so a deleted page or file can't linger on the site.
	let cleaned = false;
	eleventyConfig.on("eleventy.before", ({ directories }) => {
		if (cleaned) return; // once, not on every save while npm start runs
		cleaned = true;
		fs.rmSync(directories.output, { recursive: true, force: true });
	});

	eleventyConfig.addPassthroughCopy("src/css");
	eleventyConfig.addPassthroughCopy("src/js");
	eleventyConfig.addPassthroughCopy("src/assets");
	eleventyConfig.addPassthroughCopy("src/_redirects");

	// Runner pages are parked: kept in the repo, left out of the build.
	eleventyConfig.ignores.add("src/athletes/**");
	eleventyConfig.ignores.add("src/athletes-all.njk");
	// The crew page is parked too: its sections are on the homepage and src/_redirects sends people there.
	eleventyConfig.ignores.add("src/backyard-ultra-crew.njk");

	eleventyConfig.addFilter("clock", clock); // 2891 -> 48:11
	eleventyConfig.addFilter("one", (n) => Number(n).toFixed(1));

	// Races. Every number a page prints comes from lib/, never from the template.
	eleventyConfig.addFilter("raceCards", raceCards);
	eleventyConfig.addFilter("raceList", raceList);
	eleventyConfig.addFilter("racesByYear", racesByYear);
	eleventyConfig.addFilter("raceLinks", raceLinks);
	eleventyConfig.addFilter("paceToolRaces", paceToolRaces);
	eleventyConfig.addFilter("lapFile", lapFile);
	eleventyConfig.addFilter("paceStats", paceStats);
	eleventyConfig.addFilter("playerStats", playerStats);

	// Questions and answers as Google's FAQ data. Built from the same list the page shows.
	eleventyConfig.addFilter("faqLd", (faq) => ({
		"@context": "https://schema.org",
		"@type": "FAQPage",
		mainEntity: faq.map((f) => ({
			"@type": "Question",
			name: f.q,
			acceptedAnswer: { "@type": "Answer", text: f.a.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&") },
		})),
	}));

	return {
		dir: { input: "src", output: "public" },
		templateFormats: ["njk"],
	};
};
