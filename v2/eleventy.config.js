// backyards.run v2. A fresh site. Only the race data is shared with v1.
const { raceCards } = require("./lib/race");

module.exports = function (config) {
	config.addPassthroughCopy({ "v2/src/css": "css", "v2/src/js": "js", "v2/src/assets": "assets", "v2/src/_redirects": "_redirects" });
	config.addFilter("raceCards", (data, race) => raceCards(data, race));
	config.addFilter("faqLd", (faq) => faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })));
	config.addFilter("one", (n) => Number(n).toFixed(1));
	return {
		dir: { input: "v2/src", output: "v2/_site", includes: "_includes", data: "_data" },
		templateFormats: ["njk"],
	};
};
