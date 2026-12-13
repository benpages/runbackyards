// Check your pacing: a runner's loop times next to the top 5, with a plain verdict.
(function () {
	const data = JSON.parse(document.getElementById("pace-data").textContent);
	const input = document.getElementById("pace-runner");
	const rows = document.getElementById("pace-rows");
	const $ = (id) => document.getElementById(id);
	const clock = (t) => { t = Math.round(t); return Math.floor(t / 60) + ":" + String(t % 60).padStart(2, "0"); };
	const avg = (a) => a.reduce((s, v) => s + v, 0) / a.length;
	const w = (t) => Math.min(t / 3600, 1) * 100;
	// Pace per km or per mile, from a loop time.
	const per = data.unit === "km" ? data.loopKm : data.loopKm / 1.609344;
	const pace = (t) => clock(t / per) + "/" + data.unit;
	const mins = (s) => { s = Math.abs(s); return s < 60 ? Math.round(s) + " seconds" : Math.round(s / 60) === 1 ? "1 minute" : Math.round(s / 60) + " minutes"; };
	const winner = data.runners[0].laps.length;

	function verdict(p, d, n) {
		const end = p.laps.length === winner ? "" : ` You were out after loop ${p.laps.length}.`;
		if (d < -120) return ["Hot start", `You came out hot. Your first ${n} loops were ${mins(d)} a loop quicker than the top 5.${end}`];
		if (d > 60) return ["Easy start", `You took it easy. Your first ${n} loops were ${mins(d)} a loop slower than the top 5.${end}`];
		return ["With the pack", `You ran with the top 5. Your first ${n} loops were ${mins(d)} a loop ${d < 0 ? "quicker" : "slower"} than theirs.${end}`];
	}

	function draw() {
		const p = data.runners.find((x) => x.name.toLowerCase() === input.value.trim().toLowerCase());
		if (!p) return;
		$("pace-name").textContent = p.name;
		$("pace-key-you").textContent = p.name;
		const n = Math.min(24, p.laps.length);
		const you = avg(p.laps.slice(0, n)), top = avg(data.top.slice(0, n)), all = avg(p.laps);
		$("pace-you").textContent = clock(you); $("pace-you-p").textContent = pace(you);
		$("pace-top").textContent = clock(top); $("pace-top-p").textContent = pace(top);
		$("pace-all").textContent = clock(all); $("pace-all-p").textContent = pace(all);
		document.querySelector(".ps span").textContent = n === 24 ? "First 24 loops" : `First ${n} loops`;
		const [tag, say] = verdict(p, you - top, n);
		$("pace-tag").textContent = tag;
		$("pace-tag").className = "pv-tag " + (tag === "Hot start" ? "hot" : tag === "Easy start" ? "easy" : "pack");
		$("pace-say").textContent = say;
		let html = "";
		for (let i = 0; i < p.laps.length; i += 6) {
			const mine = p.laps.slice(i, i + 6), t = data.top.slice(i, i + mine.length).filter(Boolean);
			if (!t.length) break;
			const a = avg(mine), b = avg(t);
			html += `<div class="pd-row"><span class="pd-l">Loops ${i + 1}–${i + mine.length}</span><div class="pd-bars"><div class="pd-you" style="width:${w(a)}%"><b>${clock(a)} <i>${pace(a)}</i></b></div><div class="pd-top" style="width:${w(b)}%"><b>${clock(b)} <i>${pace(b)}</i></b></div></div></div>`;
		}
		html += `<div class="pd-end">${p.laps.length === winner ? "Won with " + winner + " loops" : "DNF after loop " + p.laps.length}</div>`;
		rows.innerHTML = html;
	}
	input.addEventListener("change", draw);
	input.addEventListener("input", draw);
	draw();
})();
