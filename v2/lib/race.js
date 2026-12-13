// Everything a v2 race page prints is worked out here, from the race data file.
const MI_PER_KM = 1 / 1.609344;

function raceCards(data, race) {
	const loopMi = race.loopKm * MI_PER_KM;
	const miles = (loops) => loops * loopMi;
	const runners = [...data.runners].sort((a, b) => a.place - b.place);

	const winner = runners[0];
	const assist = runners[1] && runners[1].loops === winner.loops - 1 ? runners[1] : null;
	const lastWoman = runners.find((r) => r.sex === "F") || null;

	// Everyone but the winner stopped. "loops" is loops completed.
	const stops = runners.filter((r) => r !== winner);
	const firstStop = Math.min(...stops.map((r) => r.loops));

	// One row per day of the race (24 loops), with who stopped that day.
	const days = [];
	for (let d = 0; d * 24 < winner.loops; d++) {
		const from = d * 24 + 1;
		const to = Math.min((d + 1) * 24, winner.loops);
		days.push({
			day: d + 1,
			from,
			to,
			cells: Array.from({ length: 24 }, (_, i) => {
				const loop = from + i;
				if (loop > winner.loops) return "off";
				if (loop === winner.loops) return "win";
				return stops.some((r) => r.loops === loop) ? "hit" : "";
			}),
			stops: stops.filter((r) => r.loops >= from && r.loops <= to).sort((a, b) => a.loops - b.loops),
		});
	}

	return {
		loopMi,
		runners: runners.map((r) => ({
			...r,
			miles: miles(r.loops),
			role: r === winner ? "winner" : r === lastWoman ? "lastWoman" : r === assist ? "assist" : "",
		})),
		winner: { ...winner, miles: miles(winner.loops) },
		assist,
		lastWoman,
		maxLoops: winner.loops,
		firstStop,
		firstStopMiles: miles(firstStop),
		days,
		starters: runners.length,
		milestones: [100, 200, 300, 400, 500].filter((m) => m / loopMi <= winner.loops + 1),
	};
}

module.exports = { raceCards };
