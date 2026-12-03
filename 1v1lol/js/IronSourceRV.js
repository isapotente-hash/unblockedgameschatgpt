// The Unity build can check for rewarded videos, but there is no inventory.
window.InitRV = function InitRV() {};

window.showRV = function showRV() {
    if (window.gameInstance) {
        window.gameInstance.SendMessage("MainMenuManagers", "RvWatchComplete", "false");
    }
};
