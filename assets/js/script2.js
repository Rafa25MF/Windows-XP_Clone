"use strict";

const intro = document.getElementById("intro");
const video = document.getElementById("meuVideo");
const btnReproduzir = document.getElementById("btnReproduzir");
const btnAudio = document.getElementById("btnAudio");
const btnPular = document.getElementById("btnPular");
const introMessage = document.getElementById("introMessage");
const loginScreen = document.getElementById("loginScreen");
const btnEntrar = document.getElementById("btnEntrar");

let introFinalizada = false;
let tentativaAutomaticaFeita = false;

function mostrarMensagem(texto) {
    introMessage.textContent = texto;
    introMessage.hidden = !texto;
}

/** Exibe o login apenas quando o vídeo termina ou a pessoa decide continuar. */
function finalizarIntro() {
    if (introFinalizada) return;
    introFinalizada = true;
    video.pause();
    intro.hidden = true;
    document.body.classList.remove("intro-active");
    loginScreen.setAttribute("aria-hidden", "false");
    btnEntrar.focus();
}

/** Mantém a abertura visível se o autoplay for bloqueado, em vez de escondê-la. */
async function reproduzirAbertura(foiAcaoDoUsuario = false) {
    if (!foiAcaoDoUsuario) {
        video.muted = true;
    }

    try {
        await video.play();
        mostrarMensagem("");
        btnReproduzir.hidden = true;
        video.controls = false;
    } catch (error) {
        video.controls = true;
        btnReproduzir.hidden = false;
        mostrarMensagem("A reprodução automática foi bloqueada. Clique em “Reproduzir abertura” para iniciar o vídeo.");
        console.warn("O navegador bloqueou a reprodução automática do vídeo.", error);
    }
}

btnReproduzir.addEventListener("click", () => reproduzirAbertura(true));

btnAudio.addEventListener("click", async () => {
    video.muted = !video.muted;
    btnAudio.textContent = video.muted ? "Ativar som" : "Desativar som";
    btnAudio.setAttribute("aria-pressed", String(!video.muted));

    if (video.paused) {
        await reproduzirAbertura(true);
    }
});

btnPular.addEventListener("click", finalizarIntro);
video.addEventListener("ended", finalizarIntro);
video.addEventListener("canplay", () => {
    if (!tentativaAutomaticaFeita) {
        tentativaAutomaticaFeita = true;
        reproduzirAbertura();
    }
}, { once: true });
video.addEventListener("error", () => {
    video.controls = true;
    btnReproduzir.hidden = true;
    mostrarMensagem("Não foi possível carregar a abertura. Use “Pular abertura” para entrar.");
});

if (video.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA) {
    tentativaAutomaticaFeita = true;
    reproduzirAbertura();
}
