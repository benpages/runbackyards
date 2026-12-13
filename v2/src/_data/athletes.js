// One entry per runner in the races v2 publishes, with every v2 race they ran.
const fs = require("fs");
const path = require("path");
const raceData = require("./raceData.js");

const slug = (n) => n.toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

module.exports = function () {
	const data = typeof raceData === "function" ? raceData() : raceData;
	const races = fs.readdirSync(path.join(__dirname, "../races")).filter((f) => f.endsWith(".njk")).map((f) => f.replace(".njk", ""));
	const people = {};
	for (const r of races) {
		const d = data[r];
		if (!d) continue;
		for (const p of d.runners) {
			const s = slug(p.name);
			people[s] = people[s] || { name: p.name, slug: s, nation: p.nation, races: [] };
			people[s].races.push({ slug: r, event: d.meta.event, place: p.place, loops: p.loops, starters: d.runners.length });
		}
	}
	return Object.values(people).sort((a, b) => a.name.localeCompare(b.name));
};
