const gameGrid = document.querySelector("#games");
const pinnedGrid = document.querySelector("#pinned");
const pinnedMessage = document.querySelector("#pinnedmessage");
const gameSearch = document.querySelector("#gamesearch");
const recommendButton = document.querySelector("#recommend");
const randomButton = document.querySelector("#random");
const suggestion = gameGrid.querySelector(".suggest")?.closest("a");
const pagination = document.querySelector("#game-pages");
const pageStatus = document.querySelector("#game-page-status");
const previousPage = document.querySelector("#previous-game-page");
const nextPage = document.querySelector("#next-game-page");
const catalogStatus = document.querySelector("#catalog-status");
const catalogCards = new Map();
const pinnedGames = readPinnedGames();
const pageSize = 60;
let gameList = [];
let matchingGames = [];
let page = 1;
let showRecommended = false;

function readPinnedGames() {
	const cookie = document.cookie.split("; ").find(item => item.startsWith("starred="));
	try {
		const values = JSON.parse(decodeURIComponent(cookie?.slice("starred=".length) ?? "[]"));
		return new Set(Array.isArray(values) ? values.filter(value => typeof value === "string") : []);
	} catch {
		return new Set();
	}
}

function gameUrl(game) {
	if (game.embedUrl) return game.embedUrl;
	const url = new URL("./play.html", document.baseURI);
	url.searchParams.set("game", game.directory);
	return url.href;
}

function gameLink(game) {
	const link = document.createElement("a");
	link.href = gameUrl(game);
	link.setAttribute("aria-label", `Play ${game.name}`);
	if (game.embedUrl) {
		link.target = "_blank";
		link.rel = "noopener noreferrer";
		link.title = game.source ? `Open ${game.name} in a new tab (${game.source})` : `Open ${game.name} in a new tab`;
	}
	return link;
}

function fallbackCover(name) {
	const canvas = document.createElement("canvas");
	canvas.width = 320;
	canvas.height = 320;
	const ctx = canvas.getContext("2d");
	if (!ctx) return "./favicon.png";
	let hash = 0;
	for (const code of name) hash = (Math.imul(31, hash) + code.codePointAt(0)) | 0;
	const hue = Math.abs(hash) % 360;
	const background = ctx.createLinearGradient(0, 0, 320, 320);
	background.addColorStop(0, `hsl(${hue} 65% 35%)`);
	background.addColorStop(1, "#191523");
	ctx.fillStyle = background;
	ctx.fillRect(0, 0, 320, 320);
	ctx.fillStyle = "#ffffff29";
	ctx.beginPath();
	ctx.arc(269, 63, 80, 0, Math.PI * 2);
	ctx.fill();
	ctx.fillStyle = "#fff";
	ctx.font = "bold 28px system-ui, sans-serif";
	ctx.textAlign = "center";
	ctx.textBaseline = "middle";
	const display = name.length > 34 ? `${name.slice(0, 33)}…` : name;
	ctx.fillText(display, 160, 171, 270);
	return canvas.toDataURL("image/png");
}

function updatePin(star, game) {
	const pinned = pinnedGames.has(game.directory);
	star.src = pinned ? "./img/star-fill.svg" : "./img/star.svg";
	star.setAttribute("aria-pressed", String(pinned));
}

function createGameCard(game, pinnedCard = false) {
	const card = document.createElement("div");
	card.className = "game";

	const launch = gameLink(game);
	const cover = document.createElement("img");
	cover.loading = "lazy";
	cover.alt = `${game.name} cover`;
	cover.addEventListener("error", () => { cover.src = fallbackCover(game.name); }, { once: true });
	const artwork = game.image && (game.embedUrl ? game.image : `${game.directory}/${game.image}`);
	cover.src = artwork || fallbackCover(game.name);
	launch.append(cover);

	const name = document.createElement("h3");
	name.textContent = game.name;
	const star = document.createElement("img");
	star.className = "star";
	star.alt = "Star";
	star.tabIndex = 0;
	star.setAttribute("role", "button");
	star.setAttribute("aria-label", `Pin ${game.name}`);
	updatePin(star, game);
	star.addEventListener("click", () => {
		if (pinnedGames.has(game.directory)) {
			pinnedGames.delete(game.directory);
		} else {
			pinnedGames.add(game.directory);
		}
		document.cookie = `starred=${encodeURIComponent(JSON.stringify([...pinnedGames]))}; Path=/; SameSite=Lax`;
		const originalStar = catalogCards.get(game.directory)?.querySelector(".star");
		if (originalStar) updatePin(originalStar, game);
		renderPinned();
		if (pinnedCard) {
			(originalStar ?? gameSearch).focus();
		}
	});
	star.addEventListener("keydown", event => {
		if (event.key === "Enter" || event.key === " ") {
			event.preventDefault();
			star.click();
		}
	});
	card.addEventListener("click", event => {
		if (!event.target.closest("a, .star")) launch.click();
	});

	const caption = document.createElement("div");
	caption.className = "game-caption";
	caption.append(star, name);
	card.append(launch, caption);
	return card;
}

function renderPinned() {
	const saved = gameList.filter(game => pinnedGames.has(game.directory));
	pinnedGrid.replaceChildren(...saved.map(game => createGameCard(game, true)));
	pinnedMessage.hidden = saved.length > 0;
}

function filterGames() {
	const query = gameSearch.value.trim().toLocaleLowerCase();
	if (suggestion) suggestion.hidden = Boolean(query);
	matchingGames = gameList.filter(game => {
		const matches = game.name.toLocaleLowerCase().includes(query) || game.directory.toLocaleLowerCase().includes(query);
		const recommended = Boolean(game.recommended) && game.recommended !== "0";
		return matches && (!showRecommended || recommended);
	});
	page = 1;
	renderPage();
}

function renderPage() {
	const lastPage = Math.max(1, Math.ceil(matchingGames.length / pageSize));
	const start = (page - 1) * pageSize;
	const cards = document.createDocumentFragment();
	if (suggestion) cards.append(suggestion);
	catalogCards.clear();
	for (const game of matchingGames.slice(start, start + pageSize)) {
		const card = createGameCard(game);
		catalogCards.set(game.directory, card);
		cards.append(card);
	}
	if (!matchingGames.length) {
		const empty = document.createElement("p");
		empty.textContent = "No games match your search.";
		cards.append(empty);
	}
	gameGrid.replaceChildren(cards);
	pagination.hidden = lastPage === 1;
	pageStatus.textContent = `Page ${page} of ${lastPage}`;
	previousPage.disabled = page === 1;
	nextPage.disabled = page === lastPage;
}

function selectRandomGame() {
	if (!gameList.length) return;
	const game = gameList[Math.floor(Math.random() * gameList.length)];
	if (game.embedUrl) window.open(game.embedUrl, "_blank", "noopener,noreferrer");
	else location.href = gameUrl(game);
}

function recommendedGames() {
	showRecommended = !showRecommended;
	recommendButton.setAttribute("aria-pressed", String(showRecommended));
	recommendButton.textContent = showRecommended ? "Click to view all games again!" : "Click to view recommended games!";
	filterGames();
}

async function fetchCatalog(url) {
	const response = await fetch(url, { cache: "no-cache" });
	if (!response.ok) throw new Error("Unable to load the game catalog.");
	return response.json();
}

function isHttpsUrl(value) {
	try {
		const url = new URL(value);
		return url.protocol === "https:" && !url.username && !url.password;
	} catch { return false; }
}

async function loadEmbeddedGames() {
	const manifest = await fetchCatalog("./embeds/index.json");
	const parts = await Promise.allSettled(manifest.map(file => fetchCatalog(`./embeds/${file}`)));
	if (parts.some(result => result.status === "rejected")) {
		catalogStatus.textContent = "Some linked games could not load. Refresh to try again.";
		catalogStatus.hidden = false;
	}
	return parts.flatMap(result => result.status === "fulfilled" ? result.value : [])
		.filter(game => isHttpsUrl(game.embedUrl))
		.map(game => ({ ...game, image: isHttpsUrl(game.image) ? game.image : "" }));
}

async function loadGameCatalog() {
	try {
		const [hosted, embedded] = await Promise.all([fetchCatalog("./games.json"), loadEmbeddedGames().catch(() => {
			catalogStatus.textContent = "Linked games could not load. Refresh to try again.";
			catalogStatus.hidden = false;
			return [];
		})]);
		gameList = [...hosted, ...embedded].sort((left, right) => left.name.localeCompare(right.name));
		gameSearch.placeholder = `Click here to search through our ${gameList.length} games!`;
		randomButton.disabled = !gameList.length;
		recommendButton.disabled = !gameList.length;
		renderPinned();
		filterGames();
	} catch {
		const message = gameGrid.querySelector("#message");
		if (message) message.textContent = "The games could not load. Refresh the page to try again.";
	}
}

previousPage.addEventListener("click", () => { page--; renderPage(); });
nextPage.addEventListener("click", () => { page++; renderPage(); });
gameSearch.addEventListener("input", filterGames);
const searchQuery = new URLSearchParams(location.search).get("q");
if (searchQuery) gameSearch.value = searchQuery;
loadGameCatalog();
