const themeProperties = ["inputbg", "inputborder", "uibg", "textcolor", "bg"];

function readCustomTheme() {
	try {
		const saved = JSON.parse(localStorage.getItem("selenite.customTheme"));
		return saved && typeof saved === "object" ? saved : {};
	} catch {
		return {};
	}
}

function customTheme() {
	localStorage.setItem("selenite.theme", "custom");
	document.body.setAttribute("theme", "custom");
	const menu = document.getElementById("customMenu");
	if (menu) menu.style.display = "block";
	loadTheme();
}

function loadTheme() {
	if (localStorage.getItem("selenite.theme") !== "custom") return;
	const values = readCustomTheme();
	for (const name of themeProperties) {
		if (typeof values[name] === "string") document.body.style.setProperty(`--${name}`, values[name]);
	}
}

function changeTheme(name, value) {
	if (!themeProperties.includes(name)) return;
	if (isValidHttpUrl(value)) value = `url("${new URL(value).href}")`;
	const values = readCustomTheme();
	values[name] = value;
	localStorage.setItem("selenite.customTheme", JSON.stringify(values));
	loadTheme();
}

function isValidHttpUrl(value) {
	try {
		return ["http:", "https:"].includes(new URL(value).protocol);
	} catch {
		return false;
	}
}

document.addEventListener("DOMContentLoaded", () => {
	loadTheme();
	const menu = document.getElementById("customMenu");
	if (!menu) return;

	for (const name of themeProperties) {
		const input = document.getElementById(name);
		if (!input) continue;
		input.addEventListener("change", () => changeTheme(name, input.value));
	}
	const imageInput = document.getElementById("bgimg");
	imageInput?.addEventListener("keydown", event => {
		if (event.key === "Enter") changeTheme("bg", imageInput.value);
	});

	if (localStorage.getItem("selenite.theme") !== "custom") return;
	menu.style.display = "block";
	const styles = getComputedStyle(document.body);
	for (const name of themeProperties) {
		const input = document.getElementById(name);
		if (!input) continue;
		const value = styles.getPropertyValue(`--${name}`).trim();
		if (name === "bg" && value.startsWith("url(")) {
			if (imageInput) imageInput.value = value.match(/^url\(["']?(.*?)["']?\)/)?.[1] ?? "";
			input.value = "#000000";
		} else {
			input.value = value;
		}
	}
});
