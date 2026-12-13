// Check your pacing: one runner's loop times against the top 5 average.
(function () {
	const data = JSON.parse(document.getElementById("pace-data").textContent);
	const svg = document.getElementById("pace-svg");
	const pick = document.getElementById("pace-runner");
	const W = 1000, H = 520, L = 70, R = 10, T = 10, B = 40;
	const lo = 44 * 60, hi = 60 * 60, n = data.top.length;
	const x = (i) => L + (i / (n - 1)) * (W - L - R);
	const y = (t) => T + (1 - (Math.min(Math.max(t, lo), hi) - lo) / (hi - lo)) * (H - T - B);
	const clock = (t) => Math.floor(t / 60) + ":" + String(Math.round(t % 60)).padStart(2, "0");
	const avg = (a) => a.reduce((s, v) => s + v, 0) / a.length;
	const line = (laps) => laps.map((t, i) => (t ? (i ? "L" : "M") + x(i).toFixed(1) + " " + y(t).toFixed(1) : "")).join(" ");

	function draw() {
		const p = data.runners[pick.value];
		let g = "";
		for (const m of [45, 50, 55, 60]) g += `<line x1="${L}" x2="${W - R}" y1="${y(m * 60)}" y2="${y(m * 60)}" class="pg"/><text x="${L - 12}" y="${y(m * 60) + 9}" text-anchor="end" class="pt">${m}</text>`;
		for (let d = 24; d < n; d += 24) g += `<line x1="${x(d - 1)}" x2="${x(d - 1)}" y1="${T}" y2="${H - B}" class="pg"/><text x="${x(d - 1)}" y="${H - 8}" text-anchor="middle" class="pt">${d}</text>`;
		g += `<path d="${line(data.top)}" class="pl-top"/>`;
		g += `<path d="${line(p.laps)}" class="pl-you"/>`;
		svg.innerHTML = g;
		const you = p.laps.slice(0, 24), top = data.top.slice(0, you.length);
		document.getElementById("pace-you").textContent = clock(avg(you));
		document.getElementById("pace-top").textContent = clock(avg(top));
		document.getElementById("pace-key-you").textContent = p.name;
	}
	pick.addEventListener("change", draw);
	draw();
})();
