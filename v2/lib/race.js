// "47:35" from seconds.
const clock = (t) => `${Math.floor(t / 60)}:${String(Math.round(t % 60)).padStart(2, "0")}`;

// Fight card stats for one runner. Loops are timed in seconds; the clock gives 3600 per loop.
function tape(r, info = {}) {
	const laps = r.laps || [];
	if (!laps.length) return null;
	// Usual loop: the 3-minute window (e.g. 54-56 min) that holds the most loops.
	const mins = laps.map((t) => Math.floor(t / 60));
	let usual = null;
	for (let m = Math.min(...mins); m <= Math.max(...mins); m++) {
		const n = mins.filter((x) => x >= m && x <= m + 2).length;
		if (!usual || n > usual.n) usual = { from: m, to: m + 2, n };
	}
	const fast = Math.min(...laps);
	const slow = Math.max(...laps);
	const close = laps.map((t, i) => (t > 3570 ? i + 1 : 0)).filter(Boolean);
	const [first, ...rest] = r.name.split(" ");
	return {
		first,
		last: rest.join(" "),
		loops: r.loops,
		age: info.age,
		nation: info.nation || r.nation,
		ig: info.ig,
		firstBackyard: info.firstBackyard,
		fast: { time: clock(fast), loop: laps.indexOf(fast) + 1 },
		slow: { time: clock(slow), loop: laps.indexOf(slow) + 1 },
		usual: `${usual.from}–${usual.to} min`,
		close,
	};
}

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

	const info = race.athletes || {};
	return {
		tapeWinner: tape(winner, info[winner.name]),
		tapeWoman: lastWoman && lastWoman !== winner ? tape(lastWoman, info[lastWoman.name]) : null,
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
