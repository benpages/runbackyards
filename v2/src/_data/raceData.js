// The data connection, shared with v1: one JSON file per race in src/_data/raceData.
const fs = require("fs");
const path = require("path");

const dir = path.join(__dirname, "../../../src/_data/raceData");

module.exports = () => {
	const races = {};
	for (const file of fs.readdirSync(dir)) {
		if (!file.endsWith(".json")) continue;
		const slug = file.replace(/\.json$/, "");
		const data = JSON.parse(fs.readFileSync(path.join(dir, file), "utf8"));
		// A snapshot with no runners or no loop times means a fetch went wrong. Stop the build and say which race.
		if (!Array.isArray(data.runners) || !data.runners.length) throw new Error(`Race data ${slug}: no runners in src/_data/raceData/${file}`);
		if (!data.runners.some((r) => Array.isArray(r.laps) && r.laps.length)) throw new Error(`Race data ${slug}: no loop times in src/_data/raceData/${file}`);
		races[slug] = data;
	}
	return races;
};
