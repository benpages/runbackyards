// Race finder: hides past races, fills the country and region filters from the races on the page.
(function () {
	const $ = (id) => document.getElementById(id);
	const country = $("f-country"), region = $("f-region"), regionBox = $("region-group");
	const today = new Date().toISOString().split("T")[0];
	const all = [...document.querySelectorAll(".finder-row")];
	const rows = all.filter((r) => r.dataset.date >= today);
	all.forEach((r) => (r.hidden = !rows.includes(r)));

	const fill = (select, values) => {
		select.length = 1; // keep the "All ..." line
		[...new Set(values.filter(Boolean))].sort().forEach((v) => select.add(new Option(v, v)));
	};

	function apply() {
		let n = 0;
		rows.forEach((r) => {
			const show = (!country.value || r.dataset.country === country.value) && (!region.value || r.dataset.region === region.value);
			r.hidden = !show;
			if (show) n++;
		});
		$("finder-count").textContent = n === rows.length ? `${n} races` : `${n} of ${rows.length} races`;
		$("finder-empty").hidden = n > 0;
	}
	function pickCountry() {
		fill(region, rows.filter((r) => country.value && r.dataset.country === country.value).map((r) => r.dataset.region));
		regionBox.hidden = region.length < 2;
		apply();
	}

	fill(country, rows.map((r) => r.dataset.country));
	country.addEventListener("change", pickCountry);
	region.addEventListener("change", apply);
	$("finder-reset").addEventListener("click", () => { country.value = ""; pickCountry(); });
	document.querySelectorAll("[data-report]").forEach((btn) => btn.addEventListener("click", () => {
		window.sendToNetlify({ "form-name": "sold-out-report", race: btn.dataset.report })
			.then(() => { btn.textContent = "Thanks for the heads up!"; btn.disabled = true; })
			.catch(() => { btn.textContent = "Error. Try again"; });
	}));
	pickCountry();
})();
