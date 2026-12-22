// Pacing guide (/learn/pacing-strategy/): pick a runner, see their loops.
// Chart pieces shared with the pacing tool come from backyard-charts.js.
(function () {
	// Loop times for races we have no lap file for.
	const STATIC_LAPS = {
		gore_bigs23: "51:32,48:41,46:58,50:17,50:57,46:20,51:55,51:26,47:44,51:44,45:23,43:36,38:09,38:35,37:36,43:50,37:50,37:35,37:32,48:52,39:28,39:01,38:38,46:05,51:28,50:46,46:29,42:00,50:18,46:48,48:56,49:44,50:02,52:57,45:42,44:29,39:01,39:39,38:43,44:56,39:11,38:39,40:05,50:02,40:32,39:55,39:04,37:41,50:49,50:19,48:19,51:12,50:20,49:41,50:22,51:00,50:52,49:08,52:19,41:53,39:07,39:58,39:22,44:57,37:53,38:07,38:37,46:54,38:45,39:03,38:35,40:07,49:59,52:24,46:17,49:21,49:03,49:19,52:40,51:13,51:47,53:24,56:34,44:18,48:57,53:46,56:12,47:45,47:04,50:17,43:37,49:57,50:32,48:15,49:11,45:18,54:06,57:32,54:55,58:45",
		geerts_bigs23: "48:02,48:12,45:40,46:14,46:40,45:39,49:08,52:02,48:40,49:47,50:33,43:16,43:56,42:33,45:43,46:02,45:53,45:04,43:51,45:03,41:25,47:28,47:02,39:26,49:35,50:41,49:08,52:43,53:56,51:26,53:22,52:47,55:40,54:02,55:41,46:44,47:35,46:45,46:28,44:37,45:10,42:32,46:36,49:16,41:19,49:28,49:37,51:35,53:15,54:43,52:54,55:40,53:21,55:32,56:10,54:15,55:40,56:17,56:52,51:52,47:55,47:17,49:57,47:47,47:30,46:19,43:36,49:27,48:55,49:30,47:34,39:28,53:56,54:21,54:32,55:09,53:17,54:56,54:30,55:12,55:07,54:47,55:45,54:40,48:36,54:24,49:19,52:33,47:42,47:46,54:04,52:37,50:24,47:29,50:07,51:04,55:40,55:22,55:06,55:50",
		wrobel_leg25: "38:26,38:40,40:59,39:34,41:44,42:29,42:08,40:06,42:37,41:23,42:23,42:27,42:52,42:56,43:26,43:26,43:46,43:14,43:14,43:50,43:23,44:26,44:35,42:51,41:34,42:42,44:40,43:03,42:21,43:29,43:30,42:58,44:11,41:36,44:24,46:25,46:40,46:46,46:51,47:32,50:12,49:35,49:33,51:54,47:06,45:03,41:24,43:07,44:11,43:27,43:51,43:01,43:41,43:13,41:17,43:29,42:31,42:54,42:49,43:12,44:00,44:52,43:32,44:11,41:45,43:17,43:04,45:02,50:07,45:11,46:53,48:10,44:01,39:58,45:16,46:00,45:18,44:01,42:21,41:46,41:58,41:26,40:08,42:32,41:45,41:31,42:02,42:52,42:00,45:24,47:03,41:22,40:54,40:49,41:00,40:34,42:03,39:47,39:40,41:20,42:07,41:59,42:09,40:33,42:40,41:49,42:55,43:25,45:09,40:57,40:39,40:42,40:06,42:15,39:10,42:35",
		wrobel_leg26: "38:46,39:00,40:35,39:22,41:24,40:43,41:16,40:47,42:10,43:19,40:08,42:46,43:23,43:45,43:44,41:56,41:49,42:41,42:41,42:14,40:59,41:42,42:11,41:58,40:46,41:56,41:42,40:55,42:50,41:37,42:08,42:20,42:10,42:14,43:01,43:02,44:24,44:22,46:01,45:56,46:26,46:30,45:11,45:06,44:13,45:01,44:22,44:15,43:26,42:15,42:38,43:02,42:18,43:19,44:00,44:02,43:27,43:40,41:57,43:43,44:56,43:33,45:36,44:42,47:20,47:28,49:24,42:50,46:34,49:40,43:24,43:52,43:42,47:03,45:16,44:22,44:34,45:12,45:30,44:53,44:54,43:26,42:26,43:51,46:34,46:05,46:42,46:20,46:10,43:45,45:12,43:21,47:01,46:42,44:26,39:40,41:39,40:07,41:47,43:24,41:30,42:20,41:38,42:35,42:10,40:30,42:54,45:27,46:11,39:39,40:55,44:58,44:52,47:47",
		gore_dcg25: "0:55:39,0:52:07,0:47:34,0:54:11,0:52:04,0:44:16,0:41:19,0:50:48,0:46:56,0:53:23,0:53:14,0:45:12,0:39:28,0:39:50,0:41:27,0:47:02,0:41:22,0:43:02,0:41:25,0:51:06,0:40:44,0:40:34,0:42:23,0:46:06,0:52:53,0:39:51,0:49:17,0:50:37,0:51:36,0:47:36,0:52:52,0:51:32,0:41:52,0:46:36,0:50:36,0:45:26,0:41:44,0:41:27,0:41:25,0:46:24,0:41:33,0:41:43,0:41:05,0:50:29,0:41:50,0:41:34,0:41:49,0:47:29,0:53:11,0:39:56,0:47:04,0:53:02,0:51:03,0:46:24,0:52:28,0:52:38,0:52:33,0:45:24,0:45:31,0:45:14,0:39:57,0:40:40,0:40:57,0:46:25,0:40:05,0:39:57,0:39:39,0:49:09,0:41:19,0:41:33,0:39:30,0:44:42,0:51:08,0:37:37,0:45:48,0:50:29,0:47:14,0:42:54,0:48:11,0:47:57,0:47:40,0:44:24,0:48:58,0:45:28,0:41:32,0:42:05,0:42:15,0:47:10,0:41:47,0:40:13,0:41:50,0:48:13,0:42:14,0:40:04,0:40:58,0:46:55,0:50:17,0:38:08,0:46:51,0:47:58,0:45:13,0:45:39,0:46:37,0:42:10,0:43:45,0:43:51,0:43:00,0:44:20,0:40:48,0:40:32,0:41:28,0:42:53,0:39:27,0:40:42,0:41:09,0:40:01,0:41:43,0:40:55,0:33:02"
	};

	// Runners, by world ranking (best loop count ever). races[0] opens first.
	const ATHLETES = [
		{
			id: "gore",
			name: "Phil Gore",
			fileName: "Gore Phil",
			initials: "PG",
			rank: "1",
			races: [
				{
					label: "Dead Cow Gully 2025",
					loops: 119,
					stat: {
						median: "44:20",
						q1: "41:24",
						q3: "47:57",
						cs: "14.8",
						pace: "6:37/km"
					},
					api: null,
					lapsKey: "gore_dcg25",
					startHour: 7,
					nightStart: 19,
					nightEnd: 7,
					loopNote: "Day loop · Night loop (7pm–7am)"
				}, {
					label: "Big's 2025",
					loops: 114,
					stat: {
						median: "46:53",
						q1: "41:01",
						q3: "52:16",
						cs: "24.0",
						pace: "7:00/km"
					},
					api: {
						dataUrl: "/races/bigs-2025/laps.json",
						startHour: 7
					},
					nightStart: 19,
					nightEnd: 7,
					loopNote: "Day loop: trail · Night loop: road (7pm–7am)"
				}, {
					label: "Big's 2023",
					loops: 100,
					stat: {
						median: "47:44",
						q1: null,
						q3: null,
						cs: "22.3",
						pace: null
					},
					api: null,
					lapsKey: "gore_bigs23",
					startHour: 7,
					nightStart: 19,
					nightEnd: 7,
					loopNote: "Day loop: trail · Night loop: road (7pm–7am)"
				}
			]
		}, {
			id: "wrobel",
			name: "Łukasz Wróbel",
			fileName: "Wróbel Łukasz",
			initials: "ŁW",
			rank: "3",
			races: [
				{
					label: "Legends 2025",
					loops: 116,
					stat: {
						median: "42:52",
						q1: null,
						q3: null,
						cs: "5.2",
						pace: null
					},
					api: null,
					lapsKey: "wrobel_leg25",
					startHour: 10,
					nightStart: 19,
					nightEnd: 7,
					loopNote: "Day loop: technical trail · Night loop: flat road (7pm–7am)"
				}, {
					label: "Legends 2026",
					loops: 114,
					stat: {
						median: "43:24",
						q1: null,
						q3: null,
						cs: null,
						pace: null
					},
					api: null,
					lapsKey: "wrobel_leg26",
					startHour: 10,
					nightStart: 19,
					nightEnd: 7,
					loopNote: "Day loop: technical trail · Night loop: flat road (7pm–7am)"
				}
			]
		}, {
			id: "steyaert",
			name: "Ivo Steyaert",
			fileName: "Steyaert Ivo",
			initials: "IS",
			rank: "7",
			races: [
				{
					label: "Big's 2025",
					loops: 113,
					stat: {
						median: null,
						q1: null,
						q3: null,
						cs: null,
						pace: null
					},
					api: {
						dataUrl: "/races/bigs-2025/laps.json",
						startHour: 7
					},
					nightStart: 19,
					nightEnd: 7,
					loopNote: "Day loop: trail · Night loop: road (7pm–7am)"
				}
			]
		}, {
			id: "noll",
			name: "Jon Noll",
			fileName: "Noll Jon",
			initials: "JN",
			rank: "9",
			races: [
				{
					label: "Big's 2025",
					loops: 111,
					stat: {
						median: "55:09",
						q1: "53:36",
						q3: "55:54",
						cs: "4.2",
						pace: "8:14/km"
					},
					api: {
						dataUrl: "/races/bigs-2025/laps.json",
						startHour: 7
					},
					nightStart: 19,
					nightEnd: 7,
					loopNote: "Day loop: trail · Night loop: road (7pm–7am)"
				}
			]
		}, {
			id: "lewis",
			name: "Harvey Lewis",
			fileName: "Lewis Harvey",
			initials: "HL",
			rank: "9",
			races: [
				{
					label: "Big's 2025",
					loops: 111,
					stat: {
						median: "54:30",
						q1: null,
						q3: null,
						cs: "5.9",
						pace: null
					},
					api: {
						dataUrl: "/races/bigs-2025/laps.json",
						startHour: 7
					},
					nightStart: 19,
					nightEnd: 7,
					loopNote: "Day loop: trail · Night loop: road (7pm–7am)"
				}, {
					label: "G1M 2026",
					loops: 58,
					stat: {
						median: "50:57",
						q1: "50:02",
						q3: "51:52",
						cs: "3.6",
						pace: "7:36/km"
					},
					api: {
						dataUrl: "/races/g1m-2026/laps.json",
						startHour: 12
					},
				}
			]
		}, {
			id: "geerts",
			name: "Merijn Geerts",
			fileName: "Geerts Merijn",
			initials: "MG",
			rank: "11",
			races: [
				{
					label: "Big's 2023",
					loops: 100,
					stat: {
						median: "49:36",
						q1: "46:45",
						q3: "54:07",
						cs: "14.9",
						pace: "7:24/km"
					},
					api: null,
					lapsKey: "geerts_bigs23",
					startHour: 7,
					nightStart: 19,
					nightEnd: 7,
					loopNote: "Day loop: trail · Night loop: road (7pm–7am)"
				}
			]
		}, {
			id: "kacprzak",
			name: "Tim Kacprzak",
			fileName: "Kacprzak Tim",
			initials: "TK",
			rank: "85",
			races: [
				{
					label: "Sydney 2026",
					loops: 75,
					stat: {
						median: null,
						q1: null,
						q3: null,
						cs: null,
						pace: null
					},
					api: {
						dataUrl: "/races/sydney-2026-apr/laps.json",
						startHour: 8
					},
				}
			]
		}, {
			id: "dowdle",
			name: "Mark Dowdle",
			fileName: "Dowdle Mark",
			initials: "MD",
			rank: "161",
			races: [
				{
					label: "G1M 2026",
					loops: 73,
					stat: {
						median: null,
						q1: null,
						q3: null,
						cs: null,
						pace: null
					},
					api: {
						dataUrl: "/races/g1m-2026/laps.json",
						startHour: 12
					},
				}
			]
		}
	];

	const { toLapMin, fmtMin, paceChartConfig } = window.BackyardCharts;
	const $ = (id) => document.getElementById(id);
	const files = {};
	let chart = null, load = 0;

	// Pace bar: 40:00 to 60:00, middle half filled, median marked.
	const pct = (m) => Math.max(0, Math.min(100, ((m - 40) / 20) * 100)).toFixed(1);
	function bar({ q1, q3, median }) {
		if (median == null) return "";
		const range = q1 != null && q3 != null;
		return `<div class="track">${range ? `<i style="left:${pct(q1)}%;width:${(pct(q3) - pct(q1)).toFixed(1)}%"></i>` : ""}<s style="left:${pct(median)}%"></s></div>
			<div class="track-x"><span>${range ? fmtMin(q1) : ""}</span><b style="left:${pct(median)}%">med ${fmtMin(median)}</b><span>${range ? fmtMin(q3) : ""}</span></div>`;
	}

	// Middle half and median of a runner's loops, without the outliers.
	function middle(laps) {
		const at = (arr, p) => { const i = p * (arr.length - 1), lo = Math.floor(i); return arr[lo] + (arr[Math.ceil(i)] - arr[lo]) * (i - lo); };
		const v = laps.filter((x) => x != null).sort((a, b) => a - b);
		if (v.length < 4) return null;
		const q1 = at(v, 0.25), q3 = at(v, 0.75), iqr = q3 - q1;
		const clean = v.filter((x) => x >= q1 - 1.5 * iqr && x <= q3 + 1.5 * iqr);
		return { q1: at(clean, 0.25), q3: at(clean, 0.75), median: at(clean, 0.5) };
	}

	async function lapsOf(race, runner) {
		if (race.lapsKey) return STATIC_LAPS[race.lapsKey].split(",").map((s) => toLapMin(s.trim()));
		const url = race.api.dataUrl;
		if (!files[url]) {
			const res = await fetch(url);
			if (!res.ok) throw new Error("HTTP " + res.status);
			files[url] = await res.json();
		}
		const r = files[url].runners.find((x) => x.n === runner.fileName);
		if (!r) throw new Error("runner not found");
		return r.l.map(toLapMin);
	}

	async function showRace(runner, i) {
		const mine = ++load, race = runner.races[i], st = race.stat;
		[...$("pace-races").children].forEach((b, n) => b.setAttribute("aria-pressed", n === i));
		let mid = { q1: toLapMin(st.q1), q3: toLapMin(st.q3), median: toLapMin(st.median) };
		const facts = [st.cs && `CS ${st.cs}%`, st.pace].filter(Boolean).join(" · ");
		$("pace-panel").innerHTML = `<div class="fig"><h3>${runner.name}</h3><p class="note">${race.label} · ${race.loops} laps</p>
			<div id="pace-bar">${bar(mid)}</div>${facts ? `<p class="note">${facts}</p>` : ""}
			<div class="chart chart-s"><canvas id="pace-chart"></canvas></div>${race.loopNote ? `<p class="note">${race.loopNote}</p>` : ""}</div>`;
		try {
			const laps = await lapsOf(race, runner);
			if (mine !== load) return; // they moved on to another runner
			if (mid.q1 == null) { mid = middle(laps) || mid; $("pace-bar").innerHTML = bar(mid); }
			if (chart) chart.destroy();
			chart = new Chart($("pace-chart"), paceChartConfig(laps, mid.median, {
				startHour: race.startHour ?? race.api.startHour, nightFrom: race.nightStart, nightTo: race.nightEnd,
			}));
		} catch (e) {
			if (mine === load) $("pace-chart").parentNode.innerHTML = `<p class="note">Chart unavailable for this race.</p>`;
		}
	}

	function showRunner(runner, btn) {
		document.querySelectorAll("#pace-runners button").forEach((b) => b.setAttribute("aria-pressed", b === btn));
		$("pace-races").hidden = runner.races.length < 2;
		$("pace-races").replaceChildren(...runner.races.map((race, i) => {
			const b = document.createElement("button");
			b.type = "button"; b.className = "btn btn-2 btn-s"; b.textContent = `${race.label} · ${race.loops} laps`;
			b.addEventListener("click", () => showRace(runner, i));
			return b;
		}));
		showRace(runner, 0);
	}

	ATHLETES.forEach((runner) => {
		const b = document.createElement("button");
		b.type = "button";
		b.innerHTML = `<span class="r-ph">${runner.initials}</span><b>${runner.name}</b><small>World #${runner.rank}</small>`;
		b.addEventListener("click", () => showRunner(runner, b));
		$("pace-runners").append(b);
	});
})();
