// Keep the Unity build's existing callback for unavailable interstitials.
function requestNewAd() {
    if (window.gameInstance) {
        window.gameInstance.SendMessage("MainMenuManagers", "OnWebCallback");
    }
}
