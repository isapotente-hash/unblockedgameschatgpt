async function showRandomQuote() {
	const quote = document.getElementById("randomquote");
	if (!quote) return;

	try {
		const response = await fetch("./quotes.json");
		if (!response.ok) return;
		const quotes = await response.json();
		if (!Array.isArray(quotes) || !quotes.length) return;
		let text = quotes[Math.floor(Math.random() * quotes.length)];
		if (text.includes("OGNUM1") && text.includes("SQRTNUM1")) {
			const number = Math.floor(Math.random() * 3000);
			text = `the square root of ${number} is ${Math.sqrt(number)}`;
		} else if (text.includes("CURRENTURL")) {
			text = location.hostname;
		}
		quote.textContent = text;
	} catch {
		// The homepage can still be used if its rotating quote is unavailable.
	}
}

showRandomQuote();
