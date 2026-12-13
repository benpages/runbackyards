// Check your pacing: each six-loop block, faster or slower than the top 5 average.
(function () {
	const data = JSON.parse(document.getElementById("pace-data").textContent);
	const input = document.getElementById("pace-runner");
	const rows = document.getElementById("pace-rows");
	const clock = (t) => { t = Math.round(t); return Math.floor(t / 60) + ":" + String(t % 60).padStart(2, "0"); };
	const avg = (a) => a.reduce((s, v) => s + v, 0) / a.length;
	const diff = (d) => (d < 0 ? "−" : "+") + clock(Math.abs(d));
	const SCALE = 240; // 4 minutes fills half the row

	function draw() {
		const p = data.runners.find((x) => x.name.toLowerCase() === input.value.trim().toLowerCase());
		if (!p) return;
		document.getElementById("pace-name").textContent = p.name;
		const you = p.laps.slice(0, 6);
		document.getElementById("pace-you").textContent = clock(avg(you));
		document.getElementById("pace-top").textContent = clock(avg(data.top.slice(0, you.length)));
		let html = "";
		for (let i = 0; i < p.laps.length; i += 6) {
			const mine = p.laps.slice(i, i + 6), top = data.top.slice(i, i + mine.length).filter(Boolean);
			if (!top.length) break;
			const d = avg(mine) - avg(top);
			const w = Math.min(Math.abs(d) / SCALE, 1) * 50;
			html += `<div class="pd-row ${d < 0 ? "fast" : "slow"}"><span class="pd-l">${i + 1}–${i + mine.length}</span><span class="pd-bar"><i style="width:${w}%"></i></span><span class="pd-v">${diff(d)}</span></div>`;
		}
		rows.innerHTML = html;
	}
	input.addEventListener("change", draw);
	input.addEventListener("input", draw);
	draw();
})();
