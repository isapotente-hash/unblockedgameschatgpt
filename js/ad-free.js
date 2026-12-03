window.seleniteAdFilterReady = Promise.resolve();

if ("serviceWorker" in navigator) {
	const activation = navigator.serviceWorker.register("./ad-filter-worker.js")
		.then(() => navigator.serviceWorker.ready)
		.catch(() => {});
	const waitLimit = new Promise(resolve => setTimeout(resolve, 3000));
	window.seleniteAdFilterReady = Promise.race([activation, waitLimit]);
}
