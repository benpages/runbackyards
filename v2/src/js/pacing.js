// Check your pacing: a runner's loop times next to the top 5, with a plain verdict.
(function () {
	const data = JSON.parse(document.getElementById("pace-data").textContent);
	const input = document.getElementById("pace-runner");
	const rows = document.getElementById("pace-rows");
	const $ = (id) => document.getElementById(id);
	const clock = (t) => { t = Math.round(t); return Math.floor(t / 60) + ":" + String(t % 60).padStart(2, "0"); };
	const avg = (a) => a.reduce((s, v) => s + v, 0) / a.length;
	// Bars start at 30 minutes, so a few minutes a loop reads as a real gap.
	const w = (t) => Math.min(Math.max((t - 1800) / 1800, 0.04), 1) * 100;
	// Pace per km or per mile, from a loop time.
	const per = data.unit === "km" ? data.loopKm : data.loopKm / 1.609344;
	const pace = (t) => clock(t / per) + "/" + data.unit;
	const mins = (s) => { s = Math.abs(s); return s < 60 ? Math.round(s) + " seconds" : Math.round(s / 60) === 1 ? "1 minute" : Math.round(s / 60) + " minutes"; };
	const winner = data.runners[0].laps.length;

	function verdict(p, d, n) {
		if (d < -120) return ["Hot start", `You came out hot. Your first ${n} loops were ${mins(d)} a loop quicker than the top 5.`];
		if (d > 60) return ["Easy start", `You took it easy. Your first ${n} loops were ${mins(d)} a loop slower than the top 5.`];
		return ["With the pack", `You ran with the top 5. Your first ${n} loops were ${mins(d)} a loop ${d < 0 ? "quicker" : "slower"} than theirs.`];
	}

	function draw() {
		const p = data.runners.find((x) => x.name.toLowerCase() === input.value.trim().toLowerCase());
		if (!p) return;
		$("pace-name").textContent = p.name;
		$("pace-key-you").textContent = p.name;
		const n = Math.min(24, p.laps.length);
		const you = avg(p.laps.slice(0, n)), top = avg(data.top.slice(0, n));
		$("pace-you").textContent = clock(you); $("pace-you-p").textContent = pace(you);
		$("pace-top").textContent = clock(top); $("pace-top-p").textContent = pace(top);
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
			html += `<div class="pd-row"><span class="pd-l">Loops ${i + 1}–${i + mine.length}</span><div class="pd-bars"><div class="pd-you" style="width:${w(a)}%"><b>${clock(a)}</b></div><div class="pd-top" style="width:${w(b)}%"><b>${clock(b)}</b></div></div></div>`;
		}
		html += `<div class="pd-end">${p.laps.length === winner ? "Won with " + winner + " loops" : "DNF after loop " + p.laps.length}</div>`;
		rows.innerHTML = html;
	}
	// Picker: a plain list under the box (the browser datalist hid every name but the one already filled in).
	const res = $("pace-res");
	let current = input.value;
	const esc = (t) => t.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
	function list() {
		const q = input.value.trim().toLowerCase();
		const hits = data.runners.filter((x) => !q || x.name.toLowerCase().includes(q)).slice(0, 8);
		res.innerHTML = hits.length
			? hits.map((x) => `<li><button type="button" data-n="${esc(x.name)}">${esc(x.name)}<span>${x.laps.length} loops</span></button></li>`).join("")
			: `<li class="none">No runner by that name</li>`;
		res.hidden = false;
	}
	function pick(name) { input.value = current = name; res.hidden = true; input.blur(); draw(); }
	input.addEventListener("focus", () => { input.value = ""; list(); });
	input.addEventListener("input", list);
	res.addEventListener("pointerdown", (e) => { const b = e.target.closest("button"); if (b) { e.preventDefault(); pick(b.dataset.n); } });
	input.addEventListener("keydown", (e) => { if (e.key === "Enter") { const b = res.querySelector("button"); if (b) pick(b.dataset.n); } });
	input.addEventListener("blur", () => { setTimeout(() => { res.hidden = true; if (!input.value.trim() || input.value !== current) input.value = current; }, 0); });
	draw();
})();
