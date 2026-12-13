// Save a card as a 1080 by 1350 image. On phones that can share files, open the share sheet.
(function () {
	const W = 1080;
	async function render(card) {
		const holder = document.createElement("div");
		holder.style.cssText = `position:fixed;left:-${W * 2}px;top:0;width:${W}px;`;
		const clone = card.cloneNode(true);
		clone.classList.add("export");
		clone.style.width = W + "px";
		holder.appendChild(clone);
		document.body.appendChild(holder);
		try {
			await document.fonts.ready;
			const inner = clone.querySelector(".c");
			return await htmlToImage.toBlob(inner, { width: W, height: inner.offsetHeight, pixelRatio: 1 });
		} finally {
			holder.remove();
		}
	}
	document.addEventListener("click", async (e) => {
		const btn = e.target.closest("[data-share]");
		if (!btn) return;
		btn.disabled = true;
		try {
			const blob = await render(document.getElementById(btn.dataset.share));
			const file = new File([blob], btn.dataset.name + ".png", { type: "image/png" });
			if (navigator.canShare && navigator.canShare({ files: [file] })) {
				await navigator.share({ files: [file] });
			} else {
				const a = document.createElement("a");
				a.href = URL.createObjectURL(blob);
				a.download = file.name;
				a.click();
				setTimeout(() => URL.revokeObjectURL(a.href), 1000);
			}
		} catch (err) {
			if (err.name !== "AbortError") console.error(err);
		} finally {
			btn.disabled = false;
		}
	});
})();
