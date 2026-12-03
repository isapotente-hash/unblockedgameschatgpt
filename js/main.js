var interval;
function check() {
	if ($("#panicmode").length > 0) {
		$("#panicmode").prop({ href: panicurl });
	}
	if ($(".seleniteminified").length > 0) {
		$.get("https://raw.githubusercontent.com/skysthelimitt/selenite-optimized/main/build/bookmark.txt", function (data) {
			$(".seleniteminified").prop({ href: data });
		});
		if ($(".seleniteminified").length > 0) {
			$.get("https://raw.githubusercontent.com/car-axle-client/car-axle-client/main/dist/build.js", function (data) {
				$(".caraxle").prop({ href: `javascript:${encodeURI(data)}` });
			});
		}
	}
}

document.addEventListener("DOMContentLoaded", function () {
	if(document.querySelectorAll('[id=adcontainer]')) {
		for(let i = 0; i < document.querySelectorAll('[id=adcontainer]').length; i++) {
			if(Math.random() < 0.5 || localStorage.getItem("selenite.adblock") == "true")
			document.querySelectorAll('[id=adcontainer]')[i].innerHTML = "";
		}
	}
	const blockClose = document.querySelector("input#blockClose");
	if (localStorage.getItem("theme")) {
		localStorage.setItem("selenite.theme", localStorage.getItem("theme"));
		localStorage.removeItem("theme");
	}
	if (localStorage.getItem("selenite.theme")) {
		document.body.setAttribute("theme", localStorage.getItem("selenite.theme"));
	} else {
		document.body.setAttribute("theme", "main");
	}
	if (document.querySelector("input#blockClose")) {
		if (localStorage.getItem("selenite.blockClose") == "true") {
			blockClose.checked = true;
		}
		blockClose.addEventListener("click", () => {
			localStorage.setItem("selenite.blockClose", blockClose.checked);
		});
	}
	if (document.querySelector("input#tabDisguise")) {
		if (localStorage.getItem("selenite.tabDisguise") == "true") {
			tabDisguise.checked = true;
		}
		tabDisguise.addEventListener("click", () => {
			localStorage.setItem("selenite.tabDisguise", tabDisguise.checked);
		});
	}

	checkAlert();
});

function checkAlert() {
	if (!Cookies.get("supportalert")) {
		const dialog = document.querySelector(".dialog-width");
		const openButton = dialog.nextElementSibling;
		const closeButton = dialog.querySelector('sl-button[slot="footer"]');
		setTimeout(() => {
			dialog.removeAttribute("display");
			dialog.show();
		}, 250);
		closeButton.addEventListener("click", () => dialog.hide());
		Cookies.set("supportalert", true, { expires: 60 });
	}
}
function setPanicMode() {
	if (!$("#panic").val().startsWith("https")) {
		document.cookie = "panicurl=https://" + $("#panic").val();
		return;
	}

	document.cookie = "panicurl=" + $("#panic").val();
}

function copyToClipboard(text) {
	navigator.clipboard.writeText(text);
	alert("Copied text!");
}

function setTheme(theme) {
	localStorage.setItem("selenite.theme", theme);
	document.body.setAttribute("theme", theme);
	if(theme != "custom") {
		document.getElementById("customMenu").style.display = "none";
		document.body.style = "";
	}
}
function setPanicMode() {
	if (!$("#panic").val().startsWith("https")) {
		document.cookie = "panicurl=https://" + $("#panic").val();
		return;
	}
	document.cookie = "panicurl=" + $("#panic").val();
}
function setPassword() {
	localStorage.setItem("selenite.password", enc.encode(document.getElementById("pass").value));
}
function delPassword() {
	location.hash = "";
	localStorage.removeItem("selenite.passwordAtt");
	localStorage.removeItem("selenite.password");
}