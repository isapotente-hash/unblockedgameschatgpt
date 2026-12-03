const gameGrid = document.querySelector("#games");
const pinnedGrid = document.querySelector("#pinned");
const pinnedMessage = document.querySelector("#pinnedmessage");
const gameSearch = document.querySelector("#gamesearch");
const recommendButton = document.querySelector("#recommend");
const randomButton = document.querySelector("#random");
const catalogCards = new Map();
const pinnedGames = readPinnedGames();
let gameList = [];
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
	const gamePath = game.directory.split("/").map(encodeURIComponent).join("/");
	return new URL(`./${gamePath}/index.html`, document.baseURI).href;
}

function updatePin(star, game) {
	const pinned = pinnedGames.has(game.directory);
	star.src = pinned ? "./img/star-fill.svg" : "./img/star.svg";
	star.setAttribute("aria-pressed", String(pinned));
}

function createGameCard(game, pinnedCard = false) {
	const card = document.createElement("div");
	card.className = "game";

	const launch = document.createElement("a");
	launch.href = gameUrl(game);
	launch.setAttribute("aria-label", `Play ${game.name}`);
	const cover = document.createElement("img");
	cover.src = `${game.directory}/${game.image}`;
	cover.alt = `${game.name} logo`;
	cover.loading = "lazy";
	launch.append(cover);

	const name = document.createElement("h1");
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
		const originalStar = catalogCards.get(game.directory).querySelector(".star");
		updatePin(originalStar, game);
		renderPinned();
		if (pinnedCard) {
			const focusTarget = originalStar.closest(".game").style.display === "none" ? gameSearch : originalStar;
			focusTarget.focus();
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

	card.append(launch, name, star);
	return card;
}

function renderPinned() {
	const saved = gameList.filter(game => pinnedGames.has(game.directory));
	pinnedGrid.replaceChildren(...saved.map(game => createGameCard(game, true)));
	pinnedMessage.hidden = saved.length > 0;
}

function filterGames() {
	const query = gameSearch.value.trim().toLocaleLowerCase();
	const suggestion = gameGrid.querySelector(".suggest");
	if (suggestion) suggestion.style.display = query ? "none" : "";
	for (const game of gameList) {
		const card = catalogCards.get(game.directory);
		const matches = game.name.toLocaleLowerCase().includes(query) || game.directory.toLocaleLowerCase().includes(query);
		const recommended = Boolean(game.recommended) && game.recommended !== "0";
		card.style.display = matches && (!showRecommended || recommended) ? "" : "none";
	}
}

function selectRandomGame() {
	if (gameList.length) {
		location.href = gameUrl(gameList[Math.floor(Math.random() * gameList.length)]);
	}
}

function recommendedGames() {
	showRecommended = !showRecommended;
	recommendButton.setAttribute("aria-pressed", String(showRecommended));
	recommendButton.textContent = showRecommended ? "Click to view all games again!" : "Click to view recommended games!";
	filterGames();
}

async function loadGameCatalog() {
	try {
		const response = await fetch("./games.json");
		if (!response.ok) throw new Error("Unable to load the game catalog.");
		const data = await response.json();
		gameList = data.sort((left, right) => left.name.localeCompare(right.name));
		gameSearch.placeholder = `Click here to search through our ${gameList.length} games!`;
		const cards = document.createDocumentFragment();
		for (const game of gameList) {
			const card = createGameCard(game);
			catalogCards.set(game.directory, card);
			cards.append(card);
		}
		gameGrid.append(cards);
		gameGrid.querySelector("#message")?.remove();
		randomButton.disabled = !gameList.length;
		recommendButton.disabled = !gameList.length;
		renderPinned();
		filterGames();
	} catch {
		const message = gameGrid.querySelector("#message");
		if (message) message.textContent = "The games could not load. Refresh the page to try again.";
	}
}

gameSearch.addEventListener("input", filterGames);
const searchQuery = new URLSearchParams(location.search).get("q");
if (searchQuery) gameSearch.value = searchQuery;
loadGameCatalog();
