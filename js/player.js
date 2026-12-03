const frame = document.getElementById("arcade-frame");
const stage = document.querySelector(".game-stage");
const viewport = document.querySelector(".game-viewport");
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
let gameSize;
let catalogViewport;
let stopSurfaceDetection;

function fitGame() {
	if (!gameSize) {
		viewport.removeAttribute("style");
		frame.removeAttribute("style");
		return;
	}

	const ratio = gameSize.width / gameSize.height;
	const width = Math.min(stage.clientWidth, stage.clientHeight * ratio);
	viewport.style.width = `${width}px`;
	viewport.style.height = `${width / ratio}px`;
	if (gameSize.fixed) {
		frame.style.width = `${gameSize.width}px`;
		frame.style.height = `${gameSize.height}px`;
		frame.style.transform = `scale(${width / gameSize.width})`;
	}
}

function usableRatio(width, height) {
	const ratio = width / height;
	return Number.isFinite(ratio) && ratio >= 0.22 && ratio <= 5;
}

function findGameSize(document, depth = 0) {
	if (!document?.defaultView) return;
	const view = document.defaultView;
	const { innerWidth: pageWidth, innerHeight: pageHeight } = view;
	const pageRatio = pageWidth / pageHeight;
	let best;

	for (const surface of document.querySelectorAll("canvas, iframe, ruffle-player, ruffle-embed, ruffle-object, embed, object")) {
		if (surface.closest("[hidden], [aria-hidden='true']") || /background|minimap|spinner/i.test(surface.id)) continue;
		const { width, height } = surface.getBoundingClientRect();
		const area = Math.min(width, pageWidth) * Math.min(height, pageHeight);
		if (width < 96 || height < 96 || area < pageWidth * pageHeight * 0.22 || area <= (best?.area ?? 0)) continue;
		const style = view.getComputedStyle(surface);
		if (style.visibility === "hidden" || style.opacity === "0") continue;

		if (surface.localName === "iframe" && depth < 2) {
			const child = findGameSize(surface.contentDocument, depth + 1);
			if (child) {
				best = { width: child.width, height: child.height, area };
				continue;
			}
		}

		const [cssWidth, cssHeight = 1] = (style.aspectRatio || "").replace(/^auto\s*/, "").split("/").map(Number);
		const nativeWidth = Number(surface.getAttribute("width"));
		const nativeHeight = Number(surface.getAttribute("height"));
		let size;
		if (usableRatio(cssWidth, cssHeight)) {
			size = { width: cssWidth, height: cssHeight };
		} else if (nativeWidth >= 96 && nativeHeight >= 96 && usableRatio(nativeWidth, nativeHeight)) {
			size = { width: nativeWidth, height: nativeHeight };
		} else if (surface.localName === "canvas" && usableRatio(width, height)) {
			size = { width, height };
		}

		if (!size) continue;
		const ratio = size.width / size.height;
		const fixed = surface.localName === "canvas" && Math.abs(width / height / ratio - 1) < 0.03 &&
			(width > pageWidth + 4 || height > pageHeight + 4);
		const fittedSurface = Math.abs(ratio / pageRatio - 1) > 0.03;
		if (fixed) best = { width, height, fixed, area };
		else if (fittedSurface) best = { ...size, area };
	}

	return best;
}

function watchGameSurface() {
	stopSurfaceDetection?.();
	const gameDocument = frame.contentDocument;
	if (catalogViewport || !gameDocument?.documentElement) return;
	let timer;
	let startupTimer;
	const observer = new MutationObserver(scheduleSample);

	function sample() {
		timer = undefined;
		const size = findGameSize(gameDocument);
		if (!size) return;
		gameSize = size;
		fitGame();
		stopSurfaceDetection();
	}

	function scheduleSample() {
		if (timer === undefined) timer = setTimeout(sample, 220);
	}

	stopSurfaceDetection = () => {
		clearTimeout(timer);
		clearTimeout(startupTimer);
		observer.disconnect();
		stopSurfaceDetection = undefined;
	};
	observer.observe(gameDocument.documentElement, {
		childList: true, subtree: true, attributes: true, attributeFilter: ["width", "height"],
	});
	startupTimer = setTimeout(scheduleSample, 1800);
	scheduleSample();
}

new ResizeObserver(fitGame).observe(stage);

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
	stopSurfaceDetection?.();
	gameSize = typeof catalogViewport === "object" ? catalogViewport : undefined;
	fitGame();
	setLoading();
	frame.src = gameUrl.href;
}

async function initializePlayer() {
	try {
		const directory = new URLSearchParams(location.search).get("game");
		const response = await fetch("./games.json", { cache: "no-cache" });
		if (!response.ok) throw new Error("The game catalog could not be loaded.");
		const games = await response.json();
		const game = games.find(item => item.directory === directory);
		if (!game) {
			loadStatus.textContent = "This game is unavailable. Choose another game from Games.";
			return;
		}

		if (game.viewport === "fluid" || usableRatio(game.viewport?.width, game.viewport?.height)) {
			catalogViewport = game.viewport;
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
	watchGameSurface();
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
