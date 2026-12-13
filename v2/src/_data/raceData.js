// The data connection, shared with v1: one JSON file per race in src/_data/raceData.
const fs = require("fs");
const path = require("path");

const dir = path.join(__dirname, "../../../src/_data/raceData");

module.exports = () => {
	const races = {};
	for (const file of fs.readdirSync(dir)) {
		if (!file.endsWith(".json")) continue;
		races[file.replace(/\.json$/, "")] = JSON.parse(fs.readFileSync(path.join(dir, file), "utf8"));
	}
	return races;
};
