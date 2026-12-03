const advertisingDomains = [
	"adnxs.com",
	"adsafeprotected.com",
	"adsterra.com",
	"amazon-adsystem.com",
	"cpmstar.com",
	"doubleclick.net",
	"googlesyndication.com",
	"imasdk.googleapis.com",
	"prebid-server.rubiconproject.com",
	"topcreativeformat.com",
	"toprevenuegate.com",
	"ultra-rv.com",
	"vast-logger.streamrail.net",
];

self.addEventListener("install", event => event.waitUntil(self.skipWaiting()));
self.addEventListener("activate", event => event.waitUntil(self.clients.claim()));
self.addEventListener("fetch", event => {
	const host = new URL(event.request.url).hostname;
	if (advertisingDomains.some(domain => host === domain || host.endsWith(`.${domain}`))) {
		event.respondWith(new Response(null, { status: 204 }));
	}
});
