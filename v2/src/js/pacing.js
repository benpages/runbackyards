// Check your pacing: a runner's average loop time per six-loop block, next to the top 5.
(function () {
	const data = JSON.parse(document.getElementById("pace-data").textContent);
	const input = document.getElementById("pace-runner");
	const rows = document.getElementById("pace-rows");
	const clock = (t) => { t = Math.round(t); return Math.floor(t / 60) + ":" + String(t % 60).padStart(2, "0"); };
	const avg = (a) => a.reduce((s, v) => s + v, 0) / a.length;
	const w = (t) => Math.min(t / 3600, 1) * 100;
	const winner = data.runners[0].laps.length;

	function draw() {
		const p = data.runners.find((x) => x.name.toLowerCase() === input.value.trim().toLowerCase());
		if (!p) return;
		document.getElementById("pace-name").textContent = p.name;
		document.getElementById("pace-key-you").textContent = p.name;
		let html = "";
		for (let i = 0; i < p.laps.length; i += 6) {
			const mine = p.laps.slice(i, i + 6), top = data.top.slice(i, i + mine.length).filter(Boolean);
			if (!top.length) break;
			const a = avg(mine), b = avg(top);
			html += `<div class="pd-row"><span class="pd-l">Loops ${i + 1}–${i + mine.length}</span><div class="pd-bars"><div class="pd-you" style="width:${w(a)}%"><b>${clock(a)}</b></div><div class="pd-top" style="width:${w(b)}%"><b>${clock(b)}</b></div></div></div>`;
		}
		html += `<div class="pd-end">${p.laps.length === winner ? "Won with " + winner + " loops" : "DNF after loop " + p.laps.length}</div>`;
		rows.innerHTML = html;
	}
	input.addEventListener("change", draw);
	input.addEventListener("input", draw);
	draw();
})();
