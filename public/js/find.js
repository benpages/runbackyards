// Find a runner. The top of the field is already in the result card, so the list starts after it.
(function () {
	const input = document.getElementById("find"), more = document.getElementById("more");
	if (!input) return;
	const rows = [...document.querySelectorAll("#all-list li")];
	const rest = rows.filter((li) => !li.classList.contains("in-top"));
	let all = false;
	function show() {
		const q = input.value.trim().toLowerCase();
		if (q) rows.forEach((li) => (li.hidden = !li.textContent.toLowerCase().includes(q)));
		else {
			rows.forEach((li) => (li.hidden = li.classList.contains("in-top")));
			rest.forEach((li, i) => (li.hidden = !all && i >= 25));
		}
		more.hidden = all || !!q;
	}
	input.addEventListener("input", show);
	// Coming from the home page search: ?find=Name fills the box.
	const q = new URLSearchParams(location.search).get("find");
	if (q) { input.value = q; show(); }
	more.addEventListener("click", () => { all = true; show(); });
})();
