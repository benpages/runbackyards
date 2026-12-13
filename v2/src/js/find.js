// Find a runner in the full list. Shows the first 25 until you search or ask for all.
(function () {
	const input = document.getElementById("find"), more = document.getElementById("more");
	if (!input) return;
	const rows = [...document.querySelectorAll("#all-list li")];
	let all = false;
	function show() {
		const q = input.value.trim().toLowerCase();
		rows.forEach((li, i) => (li.hidden = q ? !li.textContent.toLowerCase().includes(q) : !all && i >= 25));
		more.hidden = all || !!q;
	}
	input.addEventListener("input", show);
	more.addEventListener("click", () => { all = true; show(); });
})();
