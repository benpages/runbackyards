// Every form on the site: sends it to Netlify, then shows the confirmation or the error.
// Without JavaScript the form still posts the normal way.
(function () {
	// Netlify answers an accepted form with its own thank you page. If it isn't taking forms, the POST
	// just gets one of our pages back, also with status 200. So a page of ours means: not sent.
	window.sendToNetlify = async (fields) => {
		const res = await fetch(location.pathname, {
			method: "POST",
			headers: { "Content-Type": "application/x-www-form-urlencoded" },
			body: new URLSearchParams(fields).toString(),
		});
		const page = await res.text();
		if (!res.ok || page.includes("/css/site.css")) throw new Error("Netlify did not accept the form");
	};

	document.querySelectorAll("form.form").forEach((form) => {
		const button = form.querySelector('[type="submit"]');
		const error = form.querySelector(".form-error");
		const done = form.nextElementSibling;
		const label = button.textContent;
		form.addEventListener("submit", async (e) => {
			e.preventDefault();
			error.hidden = true;
			button.disabled = true;
			button.textContent = "Sending";
			try {
				await window.sendToNetlify(new FormData(form));
				form.hidden = true;
				done.hidden = false;
				done.focus({ preventScroll: true });
				done.scrollIntoView({ block: "center" });
			} catch {
				error.hidden = false;
			}
			button.disabled = false;
			button.textContent = label;
		});
	});
})();
