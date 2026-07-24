"use strict";

const shutdownIntro = document.getElementById("shutdownIntro");
const shutdownVideo = document.getElementById("shutdownVideo");
const powerScreen = document.getElementById("powerScreen");
const shutdownMessage = document.getElementById("shutdownMessage");
const shutdownPlay = document.getElementById("shutdownPlay");
const skipShutdown = document.getElementById("skipShutdown");
const powerButton = document.getElementById("powerButton");
let powerVisible = false;

function showPowerScreen() {
    if (powerVisible) return;
    powerVisible = true;
    shutdownVideo.pause();
    shutdownIntro.hidden = true;
    powerScreen.hidden = false;
    powerButton.focus();
}

async function playShutdownVideo() {
    shutdownIntro.hidden = false;
    powerScreen.hidden = true;
    powerVisible = false;
    shutdownMessage.hidden = true;
    try {
        shutdownVideo.muted = true;
        await shutdownVideo.play();
    } catch {
        shutdownMessage.textContent = "O navegador bloqueou a reprodução automática. Use “Reproduzir desligamento” ou “Continuar”.";
        shutdownMessage.hidden = false;
    }
}

shutdownVideo.addEventListener("ended", showPowerScreen);
shutdownVideo.addEventListener("error", () => {
    shutdownMessage.textContent = "Não foi possível carregar a animação. Você ainda pode continuar para desligar.";
    shutdownMessage.hidden = false;
});
shutdownPlay.addEventListener("click", playShutdownVideo);
skipShutdown.addEventListener("click", showPowerScreen);
powerButton.addEventListener("click", () => {
    window.location.href = "index.html";
});

playShutdownVideo();
