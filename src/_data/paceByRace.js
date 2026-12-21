// Top 5 pace for every race that has a page, for the pacing guide.
// Race facts come from the race pages in v2/src/races, loop times from raceData,
// so a new race page shows up in the guide by itself.
const fs = require("fs");
const path = require("path");
const matter = require("gray-matter");
const { raceCards } = require("../../v2/lib/race");
const { paceStats } = require("../../v2/lib/pace");

const pages = path.join(__dirname, "../../v2/src/races");
const data = path.join(__dirname, "raceData");

module.exports = () => paceStats(fs.readdirSync(pages).filter((f) => f.endsWith(".njk")).map((f) => {
	const page = matter(fs.readFileSync(path.join(pages, f), "utf8")).data;
	const results = JSON.parse(fs.readFileSync(path.join(data, `${page.race.slug}.json`), "utf8"));
	return { url: page.permalink, race: page.race, r: raceCards(results, page.race) };
}));
