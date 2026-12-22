// Loop time charts. The pacing tool (/pace-tool/) and the pacing guide share this file.
// Lap files: /races/<slug>/laps.json = { runners: [{ n: "Last First", t: loops, l: ["48:30", ...] }] }
(function () {
	// Colors and font come from the tokens at the top of site.css.
	const token = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
	const ACCENT = token("--accent"), QUIET = token("--quiet"), GRID = "rgba(0,0,0,0.06)", NIGHT = "rgba(20,30,90,0.07)";
	Chart.defaults.font.family = token("--font");
	Chart.defaults.color = QUIET;
	Chart.register(window["chartjs-plugin-annotation"]);

	// Line styles, in finishing order.
	const LINES = [
		[ACCENT, []], ["#a1a1a6", []], ["#1A5276", []], ["#2471A3", [5, 3]], ["#D35400", []], ["#1E8449", [4, 2]], ["#117A65", []], ["#0E6655", [6, 2]],
		["#7D3C98", []], ["#6C3483", [4, 2]], ["#4A235A", [2, 2]], ["#B7950B", []], ["#935116", [5, 2]], ["#616A6B", []], ["#2C3E50", [3, 3]],
	];
	const LEGEND_FIRST = 15;

	// "43:58" or "0:43:58" to minutes.
	function toLapMin(time) {
		if (!time) return null;
		const p = time.split(":").map(Number);
		if (p.length < 2 || p.some(isNaN)) return null;
		return p.length === 3 ? p[0] * 60 + p[1] + p[2] / 60 : p[0] + p[1] / 60;
	}
	function fmtMin(minutes) {
		const s = Math.round(minutes * 60);
		return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
	}
	function hourName(loop, startHour) {
		const h = (startHour + loop - 1) % 24;
		return `${h % 12 || 12} ${h < 12 ? "am" : "pm"}`;
	}

	// Loops run at night, as [from, to] on the loop axis.
	function nightBands(startHour, loops, from = 21, to = 6) {
		const bands = [];
		let open = null;
		for (let i = 1; i <= loops + 1; i++) {
			const h = (startHour + i - 1) % 24;
			const night = from > to ? h >= from || h < to : h >= from && h < to;
			if (night && open === null) open = i - 1.5;
			if (!night && open !== null) { bands.push([open, i - 1.5]); open = null; }
		}
		if (open !== null) bands.push([open, loops - 0.5]);
		return bands;
	}

	// The one loop time chart. Both pages build on this.
	function chartConfig({ loops, datasets, yMin, yMax, race, nightLabels = false }) {
		const labels = Array.from({ length: loops }, (_, i) => `L${i + 1}`);
		const step = loops > 60 ? 10 : loops > 30 ? 5 : loops > 15 ? 2 : 1;
		const annotations = {};
		if (race.startHour !== undefined) {
			nightBands(race.startHour, loops, race.nightFrom, race.nightTo).forEach(([a, b], i) => {
				annotations["night" + i] = { type: "box", xMin: a, xMax: b, yMin, yMax, backgroundColor: NIGHT, borderWidth: 0 };
				const mid = Math.round((a + b) / 2);
				if (nightLabels && mid < loops - 1) {
					annotations["nightLabel" + i] = { type: "label", xValue: mid, yValue: yMax - 0.7, content: `Night ${i + 1}`, font: { size: 9 }, color: "rgba(20,40,120,0.35)" };
				}
			});
		}
		return {
			type: "line",
			data: { labels, datasets: datasets.map((d) => ({ backgroundColor: "transparent", borderWidth: 2, pointRadius: 0, pointHoverRadius: 4, tension: 0.2, spanGaps: false, ...d })) },
			options: {
				responsive: true, maintainAspectRatio: false, animation: false,
				interaction: { mode: "index", intersect: false },
				plugins: {
					legend: { display: false },
					annotation: { annotations },
					tooltip: {
						filter: (item) => item.parsed.y != null,
						callbacks: {
							title: (c) => { const n = c[0].dataIndex + 1; return race.startHour !== undefined ? `Loop ${n} · ${hourName(n, race.startHour)}` : `Loop ${n}`; },
							label: (c) => ` ${c.dataset.label ? c.dataset.label + ": " : ""}${fmtMin(c.parsed.y)}`,
						},
					},
				},
				scales: {
					x: { ticks: { maxRotation: 0, autoSkip: false, callback: (_v, i) => ((i + 1) % step === 0 || i === 0 ? labels[i] : "") }, grid: { color: GRID } },
					y: { min: yMin, max: yMax, title: { display: true, text: "Lap time (min)" }, grid: { color: GRID } },
				},
			},
		};
	}

	// One runner, with their median as a dashed line.
	function paceChartConfig(laps, median, race) {
		const known = laps.filter((v) => v != null);
		const config = chartConfig({
			loops: laps.length, datasets: [{ data: laps, borderColor: ACCENT }], race,
			yMin: known.length ? Math.max(30, Math.floor(Math.min(...known)) - 2) : 38, yMax: 65,
		});
		config.options.plugins.annotation.annotations.median = { type: "line", yMin: median, yMax: median, borderColor: ACCENT + "80", borderWidth: 1.5, borderDash: [5, 4] };
		return config;
	}

	// The pacing tool: pick a race, show and hide runners.
	function createPaceTool({ races }) {
		const $ = (id) => document.getElementById(id);
		const status = $("status"), main = $("pace-main"), select = $("raceSelect"), search = $("runnerSearch"), legend = $("legend");
		let chart = null, runners = [], expanded = false;

		select.innerHTML = races.map((r) => `<option value="${r.id}">${r.label}</option>`).join("");

		// Show the runners for which test(index) is true. The axis ends at the longest line shown.
		function show(test) {
			runners.forEach((_, i) => chart.setDatasetVisibility(i, test(i)));
			const shown = runners.filter((_, i) => chart.isDatasetVisible(i));
			chart.options.scales.x.max = `L${Math.max(0, ...shown.map((r) => r.t)) || runners[0].t}`;
			chart.update("none");
			legend.querySelectorAll("[data-i]").forEach((b) => b.setAttribute("aria-pressed", chart.isDatasetVisible(+b.dataset.i)));
		}
		function filter() {
			const q = search.value.trim().toLowerCase();
			legend.querySelectorAll("[data-i]").forEach((b) => (b.hidden = q ? !b.dataset.name.includes(q) : !expanded && +b.dataset.i >= LEGEND_FIRST));
			$("legend-more").hidden = !!q || expanded || runners.length <= LEGEND_FIRST;
		}
		function drawLegend() {
			legend.replaceChildren(...runners.map((r, i) => {
				const [color, dash] = LINES[i % LINES.length];
				const b = document.createElement("button");
				b.type = "button"; b.className = "leg"; b.dataset.i = i; b.dataset.name = `${r.name} ${r.n}`.toLowerCase();
				b.innerHTML = `<svg width="24" height="12" aria-hidden="true"><line x1="0" y1="6" x2="24" y2="6" stroke="${color}" stroke-width="2.5" stroke-dasharray="${dash.join(" ")}"/></svg>`;
				b.append(r.label);
				b.addEventListener("click", () => show((n) => (n === i) !== chart.isDatasetVisible(n)));
				return b;
			}));
			$("legend-more").textContent = `+${runners.length - LEGEND_FIRST} more runners`;
			filter();
		}

		async function load(race) {
			status.textContent = `Loading ${race.label}...`;
			status.hidden = false; main.hidden = true; search.value = ""; expanded = false;
			try {
				const res = await fetch(race.dataUrl);
				if (!res.ok) throw new Error(`HTTP ${res.status}`);
				runners = (await res.json()).runners.filter((r) => r.l.length).sort((a, b) => b.t - a.t).map((r) => {
					const [last, ...first] = r.n.split(" ");
					return { ...r, name: [...first, last].join(" "), label: `${last} (${r.t})`, laps: r.l.map(toLapMin) };
				});
				const loops = runners[0].t, times = runners.flatMap((r) => r.laps).filter(Boolean);
				const stats = [
					[runners.length, "Runners"], [loops, "Most laps", runners[0].name],
					[fmtMin(times.reduce((a, b) => a + b, 0) / times.length), "Avg lap (all)"], [`${loops}h`, "Race duration", `~${(loops / 24).toFixed(1)} days`],
				];
				$("statsRow").innerHTML = stats.map(([v, l, sub]) => `<div class="stat"><b>${v}</b><span>${l}</span>${sub ? `<span>${sub}</span>` : ""}</div>`).join("");
				status.hidden = true; main.hidden = false;
				if (chart) chart.destroy();
				chart = new Chart($("chart"), chartConfig({
					loops, race, yMin: 38, yMax: 62, nightLabels: true,
					datasets: runners.map((r, i) => ({
						label: r.label, data: Array.from({ length: loops }, (_, n) => r.laps[n] ?? null),
						borderColor: LINES[i % LINES.length][0], borderDash: LINES[i % LINES.length][1],
					})),
				}));
				drawLegend();
				show((i) => i < 2);
			} catch (e) {
				status.textContent = `Could not load ${race.label}: ${e.message}.`;
				status.hidden = false;
			}
		}

		$("btnTop2").addEventListener("click", () => show((i) => i < 2));
		$("btnAll").addEventListener("click", () => show(() => true));
		$("btnNone").addEventListener("click", () => show(() => false));
		$("legend-more").addEventListener("click", () => { expanded = true; filter(); });
		search.addEventListener("input", filter);
		select.addEventListener("change", () => load(races.find((r) => r.id === select.value)));
		load(races[0]);
	}

	window.BackyardCharts = { createPaceTool, paceChartConfig, toLapMin, fmtMin };
})();
