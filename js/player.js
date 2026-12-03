const frame = document.getElementById("arcade-frame");
const stage = document.querySelector(".game-stage");
const title = document.getElementById("game-title");
const cover = document.getElementById("game-cover");
const loadStatus = document.getElementById("load-status");
const actionStatus = document.getElementById("action-status");
const shareLink = document.getElementById("share-link");
const reload = document.getElementById("reload-game");
const fullscreen = document.getElementById("fullscreen-game");
const exitFullscreen = document.getElementById("exit-fullscreen");
const openDirect = document.getElementById("open-direct");
const share = document.getElementById("share-game");
const toggle = document.getElementById("toggle-tools");
const actions = document.getElementById("game-actions");

let gameUrl;

function announce(message) {
	actionStatus.textContent = message;
	actionStatus.hidden = !message;
}

function setLoading() {
	loadStatus.textContent = "Loading game…";
	loadStatus.hidden = false;
}

function navigateGame() {
	if (!gameUrl) return;
	setLoading();
	frame.src = gameUrl.href;
}

async function initializePlayer() {
	try {
		const directory = new URLSearchParams(location.search).get("game");
		const response = await fetch("./games.json");
		if (!response.ok) throw new Error("The game catalog could not be loaded.");
		const games = await response.json();
		const game = games.find(item => item.directory === directory);
		if (!game) {
			loadStatus.textContent = "Game not found. Choose a game from Games.";
			return;
		}

		const gameFolder = game.directory.split("/").map(encodeURIComponent).join("/");
		gameUrl = new URL(`./${gameFolder}/index.html`, document.baseURI);
		title.textContent = game.name;
		document.title = `${game.name} | Selenite`;
		frame.title = game.name;
		if (game.image) {
			const imagePath = game.image.split("/").map(encodeURIComponent).join("/");
			cover.addEventListener("error", () => { cover.src = "./favicon.ico"; }, { once: true });
			cover.src = new URL(`./${gameFolder}/${imagePath}`, document.baseURI).href;
		}
		openDirect.href = gameUrl.href;
		openDirect.hidden = false;
		share.disabled = false;

		await window.seleniteAdFilterReady;
		reload.disabled = false;
		fullscreen.disabled = false;
		navigateGame();
	} catch {
		loadStatus.textContent = "The game catalog could not load. Try again from Games.";
	}
}

frame.addEventListener("load", () => {
	if (!gameUrl || !frame.hasAttribute("src")) return;
	loadStatus.hidden = true;
});
reload.addEventListener("click", navigateGame);
fullscreen.addEventListener("click", async () => {
	try {
		await stage.requestFullscreen();
	} catch {
		stage.classList.add("expanded");
	}
	exitFullscreen.hidden = false;
	frame.focus();
});
exitFullscreen.addEventListener("click", async () => {
	if (document.fullscreenElement === stage) await document.exitFullscreen();
	stage.classList.remove("expanded");
	exitFullscreen.hidden = true;
	fullscreen.focus();
});
document.addEventListener("fullscreenchange", () => {
	if (!document.fullscreenElement && !stage.classList.contains("expanded")) {
		exitFullscreen.hidden = true;
	}
});
share.addEventListener("click", async () => {
	try {
		await navigator.clipboard.writeText(location.href);
		shareLink.hidden = true;
		announce("Game link copied.");
	} catch {
		shareLink.value = location.href;
		shareLink.hidden = false;
		shareLink.select();
		announce("Copy the selected game link.");
	}
});
toggle.addEventListener("click", () => {
	actions.hidden = !actions.hidden;
	toggle.setAttribute("aria-expanded", String(!actions.hidden));
	toggle.textContent = actions.hidden ? "Show tools" : "Hide tools";
});

try {
	const theme = localStorage.getItem("selenite.theme");
	if (theme) document.body.setAttribute("theme", theme);
} catch {
	// The player can run without theme storage.
}

initializePlayer();
