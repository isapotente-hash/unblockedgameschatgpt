// Selenite save files use the format shared with 3kh0.
function getMainSave() {
	const storage = Object.entries(localStorage).filter(([key]) => key !== "supportalert");
	const json = JSON.stringify(storage).replace(/[^\x00-\x7F]/g, character =>
		`\\u${character.charCodeAt(0).toString(16).padStart(4, "0")}`
	);
	const save = { localStorage: btoa(json), cookies: btoa(document.cookie) };
	return CryptoJS.AES.encrypt(btoa(JSON.stringify(save)), "egamepass").toString();
}

function downloadMainSave() {
	try {
		const url = URL.createObjectURL(new Blob([getMainSave()]));
		const link = document.createElement("a");
		link.href = url;
		link.download = "your.selenite.save";
		link.click();
		setTimeout(() => URL.revokeObjectURL(url), 1000);
	} catch {
		alert("The save could not be downloaded. Try refreshing the page.");
	}
}

function getMainSaveFromUpload(data, key) {
	const decrypted = CryptoJS.AES.decrypt(data, key || "egamepass").toString(CryptoJS.enc.Utf8);
	const save = JSON.parse(atob(decrypted));
	const entries = JSON.parse(atob(save.localStorage));
	const cookies = atob(save.cookies);
	if (!Array.isArray(entries) || entries.some(entry =>
		!Array.isArray(entry) || entry.length !== 2 || entry.some(value => typeof value !== "string")
	)) {
		throw new Error("Invalid save file");
	}
	for (const [key, value] of entries) localStorage.setItem(key, value);
	for (const cookie of cookies.split(";").map(value => value.trim())) {
		if (cookie.includes("=")) document.cookie = `${cookie}; Path=/`;
	}
}

function uploadMainSave(key) {
	const input = document.querySelector(".hiddenUpload");
	if (!input) return;
	input.value = "";
	input.onchange = async () => {
		const file = input.files?.[0];
		if (!file) return;
		const button = document.getElementById("upload");
		try {
			getMainSaveFromUpload(await file.text(), key);
			if (button) {
				button.textContent = "Upload Successful!";
				setTimeout(() => { button.textContent = "Upload Save"; }, 3000);
			}
		} catch {
			alert("This save file could not be read. Check the file and its password.");
		}
	};
	input.click();
}
