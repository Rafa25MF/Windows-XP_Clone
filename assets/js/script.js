"use strict";

const startButton = document.getElementById("iniciar");
const startMenu = document.getElementById("menuIniciar");
const desktop = document.getElementById("desktop");
const virtualDesktopFiles = document.getElementById("virtualDesktopFiles");
const recycleDesktop = document.getElementById("recycleDesktop");
const filesDesktop = document.getElementById("filesDesktop");
const quickLaunchButtons = [...document.querySelectorAll(".quick-launch [data-window]")];
const appWindows = [...document.querySelectorAll(".xp-window")].filter((item) => item.id !== "saveDialog");
const fileManagerItems = document.getElementById("fileManagerItems");
const recycleItems = document.getElementById("recycleItems");
const recycleMessage = document.getElementById("recycleMessage");
const emptyRecycleButton = document.getElementById("emptyRecycle");
const contextMenu = document.getElementById("desktopContextMenu");
const contextOpen = document.getElementById("contextOpen");
const contextRename = document.getElementById("contextRename");
const contextMoveToFiles = document.getElementById("contextMoveToFiles");
const contextDelete = document.getElementById("contextDelete");
const contextProtected = document.getElementById("contextProtected");
let topZIndex = 200;
let contextTarget = null;

// A grade é lógica: ela alinha os ícones sem desenhar linhas na área de trabalho.
const DESKTOP_GRID = { originX: 16, originY: 12, column: 116, row: 116 };

const STORAGE_KEYS = {
    files: "windows-xp-clone:virtual-files",
    positions: "windows-xp-clone:desktop-positions",
    labels: "windows-xp-clone:desktop-labels",
    note: "windows-xp-clone:notepad"
};

const defaultPositions = {
    recycle: { x: 16, y: 16 },
    "windows-history": { x: 16, y: 132 },
    "linux-history": { x: 16, y: 248 },
    "mac-history": { x: 16, y: 364 },
    notepad: { x: 134, y: 16 },
    calculator: { x: 134, y: 132 },
    paint: { x: 134, y: 248 },
    files: { x: 134, y: 364 }
};

function readStorage(key, fallback) {
    try {
        const value = JSON.parse(localStorage.getItem(key));
        return value ?? fallback;
    } catch {
        return fallback;
    }
}

let virtualFiles = readStorage(STORAGE_KEYS.files, []).map((file) => ({ ...file, location: file.location || "desktop" }));
let desktopPositions = readStorage(STORAGE_KEYS.positions, {});
let desktopLabels = readStorage(STORAGE_KEYS.labels, {});

function writeStorage(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
        console.warn("Não foi possível gravar os dados locais do Windows XP.", error);
    }
}

function saveVirtualFiles() {
    writeStorage(STORAGE_KEYS.files, virtualFiles);
}

function saveDesktopPositions() {
    writeStorage(STORAGE_KEYS.positions, desktopPositions);
}

function saveDesktopLabels() {
    writeStorage(STORAGE_KEYS.labels, desktopLabels);
}

function generateId() {
    return window.crypto?.randomUUID?.() || `xp-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function formatDate(value) {
    return new Date(value).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
}

function fileIcon(file) {
    if (file.type === "paint") return "🖼️";
    if (file.type === "pdf") return "📕";
    return "📝";
}

function fileKindLabel(file) {
    if (file.type === "paint") return "Imagem do Paint";
    if (file.type === "pdf") return "Documento PDF";
    return "Documento do Bloco de Notas";
}

function activeFiles() {
    return virtualFiles.filter((file) => !file.trashed);
}

function desktopFiles() {
    return activeFiles().filter((file) => file.location === "desktop");
}

function folderFiles() {
    return activeFiles().filter((file) => file.location === "files");
}

function getDesktopPosition(id, fallback) {
    const position = desktopPositions[id];
    if (position && Number.isFinite(position.x) && Number.isFinite(position.y)) return position;
    return fallback;
}

function snapToGrid(x, y) {
    return {
        x: DESKTOP_GRID.originX + Math.round((x - DESKTOP_GRID.originX) / DESKTOP_GRID.column) * DESKTOP_GRID.column,
        y: DESKTOP_GRID.originY + Math.round((y - DESKTOP_GRID.originY) / DESKTOP_GRID.row) * DESKTOP_GRID.row
    };
}

function getOccupiedCells(excludedId) {
    return [...document.querySelectorAll(".desktop-icon[data-desktop-id]")]
        .filter((icon) => icon.dataset.desktopId !== excludedId && icon.style.left !== "")
        .map((icon) => ({ x: icon.offsetLeft, y: icon.offsetTop }));
}

function findAvailableGridPosition(id, x, y) {
    const occupied = getOccupiedCells(id);
    const desired = snapToGrid(x, y);
    const isFree = (candidate) => !occupied.some((item) => Math.abs(item.x - candidate.x) < 30 && Math.abs(item.y - candidate.y) < 30);
    if (isFree(desired)) return desired;
    for (let distance = 1; distance < 20; distance += 1) {
        for (let col = -distance; col <= distance; col += 1) {
            for (const row of [-distance, distance]) {
                const candidate = { x: desired.x + col * DESKTOP_GRID.column, y: desired.y + row * DESKTOP_GRID.row };
                if (isFree(candidate)) return candidate;
            }
        }
    }
    return desired;
}

function applyDesktopPosition(element, id, fallback) {
    const stored = getDesktopPosition(id, fallback);
    const position = findAvailableGridPosition(id, stored.x, stored.y);
    element.style.left = `${position.x}px`;
    element.style.top = `${position.y}px`;
}

function setDesktopPosition(id, x, y) {
    const maxX = Math.max(0, desktop.clientWidth - 112);
    const maxY = Math.max(0, desktop.clientHeight - 112);
    const snapped = snapToGrid(x, y);
    desktopPositions[id] = { x: Math.round(Math.min(maxX, Math.max(0, snapped.x))), y: Math.round(Math.min(maxY, Math.max(0, snapped.y))) };
    saveDesktopPositions();
}

/** Atualiza o relógio da bandeja no lado direito da barra. */
function updateClock() {
    document.getElementById("relogio").textContent = new Date().toLocaleTimeString("pt-BR", {
        hour: "2-digit",
        minute: "2-digit"
    });
}

function updateOpenIndicators() {
    quickLaunchButtons.forEach((button) => {
        const target = document.getElementById(button.dataset.window);
        const isOpen = Boolean(target && !target.hidden);
        button.classList.toggle("is-open", isOpen);
        button.setAttribute("aria-pressed", String(isOpen));
    });
}

function bringToFront(windowElement) {
    topZIndex += 1;
    windowElement.style.zIndex = String(topZIndex);
    appWindows.forEach((item) => item.classList.toggle("active-window", item === windowElement));
    updateOpenIndicators();
}

function closeStartMenu() {
    startMenu.hidden = true;
    startButton.setAttribute("aria-expanded", "false");
}

function openWindow(windowId) {
    const windowElement = document.getElementById(windowId);
    if (!windowElement?.classList.contains("xp-window") || windowElement.id === "saveDialog") return;
    windowElement.hidden = false;
    bringToFront(windowElement);
    closeStartMenu();
}

function minimizeWindow(windowElement) {
    windowElement.hidden = true;
    windowElement.classList.remove("active-window");
    updateOpenIndicators();
}

function closeWindow(windowElement) {
    windowElement.hidden = true;
    windowElement.classList.remove("active-window");
    updateOpenIndicators();
}

function installWindowDragging(windowElement) {
    const titlebar = windowElement.querySelector(".window-titlebar");
    if (!titlebar) return;
    titlebar.addEventListener("pointerdown", (event) => {
        if (event.target.closest("button")) return;
        event.preventDefault();
        bringToFront(windowElement);
        titlebar.setPointerCapture(event.pointerId);
        const startLeft = windowElement.offsetLeft;
        const startTop = windowElement.offsetTop;
        const startX = event.clientX;
        const startY = event.clientY;
        const move = (moveEvent) => {
            const maxLeft = Math.max(0, desktop.clientWidth - windowElement.offsetWidth);
            const maxTop = Math.max(0, desktop.clientHeight - 32);
            windowElement.style.left = `${Math.min(maxLeft, Math.max(0, startLeft + moveEvent.clientX - startX))}px`;
            windowElement.style.top = `${Math.min(maxTop, Math.max(0, startTop + moveEvent.clientY - startY))}px`;
        };
        const stop = () => {
            titlebar.removeEventListener("pointermove", move);
            titlebar.removeEventListener("pointerup", stop);
            titlebar.removeEventListener("pointercancel", stop);
        };
        titlebar.addEventListener("pointermove", move);
        titlebar.addEventListener("pointerup", stop);
        titlebar.addEventListener("pointercancel", stop);
    });
}

function isPointOverRecycle(clientX, clientY) {
    return isPointOverElement(recycleDesktop, clientX, clientY);
}

function isPointOverElement(element, clientX, clientY) {
    const rect = element.getBoundingClientRect();
    return clientX >= rect.left && clientX <= rect.right && clientY >= rect.top && clientY <= rect.bottom;
}

function moveFileToTrash(fileId) {
    const file = virtualFiles.find((item) => item.id === fileId);
    if (!file) return;
    file.trashed = true;
    file.updatedAt = Date.now();
    saveVirtualFiles();
    renderVirtualDesktop();
    renderFileLists();
}

function moveFileToFolder(fileId) {
    const file = virtualFiles.find((item) => item.id === fileId && !item.trashed);
    if (!file) return;
    file.location = "files";
    file.updatedAt = Date.now();
    saveVirtualFiles();
    renderVirtualDesktop();
    renderFileLists();
}

function moveFileToDesktop(fileId) {
    const file = virtualFiles.find((item) => item.id === fileId && !item.trashed);
    if (!file) return;
    file.location = "desktop";
    file.updatedAt = Date.now();
    saveVirtualFiles();
    renderVirtualDesktop();
    renderFileLists();
}

function restoreFile(fileId) {
    const file = virtualFiles.find((item) => item.id === fileId);
    if (!file) return;
    file.trashed = false;
    file.updatedAt = Date.now();
    saveVirtualFiles();
    renderVirtualDesktop();
    renderFileLists();
}

function getIconLabel(icon) {
    return icon.querySelector("span:last-child")?.textContent.trim() || "Item";
}

function applySavedDesktopLabels() {
    document.querySelectorAll(".desktop-icon[data-desktop-id]").forEach((icon) => {
        const savedLabel = desktopLabels[icon.dataset.desktopId];
        if (savedLabel && !icon.dataset.fileId) icon.querySelector("span:last-child").textContent = savedLabel;
    });
}

function hideContextMenu() {
    contextMenu.hidden = true;
    contextTarget = null;
}

function showContextMenu(icon, clientX, clientY) {
    contextTarget = icon;
    const virtualFile = icon.dataset.fileId ? virtualFiles.find((file) => file.id === icon.dataset.fileId && !file.trashed) : null;
    const protectedItem = !virtualFile;
    contextMoveToFiles.hidden = !virtualFile || virtualFile.location === "files";
    contextDelete.hidden = protectedItem;
    contextProtected.hidden = !protectedItem;
    contextMenu.hidden = false;
    const bounds = contextMenu.getBoundingClientRect();
    contextMenu.style.left = `${Math.max(8, Math.min(clientX, window.innerWidth - bounds.width - 8))}px`;
    contextMenu.style.top = `${Math.max(8, Math.min(clientY, window.innerHeight - bounds.height - 8))}px`;
}

function renameContextTarget() {
    if (!contextTarget) return;
    const currentName = getIconLabel(contextTarget);
    const renamed = window.prompt("Novo nome:", currentName)?.trim();
    if (!renamed || renamed === currentName) return;
    if (contextTarget.dataset.fileId) {
        const file = virtualFiles.find((item) => item.id === contextTarget.dataset.fileId && !item.trashed);
        if (!file) return;
        file.name = renamed;
        file.updatedAt = Date.now();
        saveVirtualFiles();
        renderVirtualDesktop();
        renderFileLists();
        return;
    }
    desktopLabels[contextTarget.dataset.desktopId] = renamed;
    saveDesktopLabels();
    contextTarget.querySelector("span:last-child").textContent = renamed;
}

function installDesktopIcon(icon, fallback) {
    const positionId = icon.dataset.desktopId;
    applyDesktopPosition(icon, positionId, fallback);
    let moved = false;

    icon.addEventListener("click", (event) => {
        if (icon.dataset.justDragged === "true") {
            event.preventDefault();
            icon.dataset.justDragged = "false";
            return;
        }
        document.querySelectorAll(".desktop-icon").forEach((item) => item.classList.remove("selected"));
        icon.classList.add("selected");
    });

    const openIcon = () => {
        if (icon.dataset.fileId) openVirtualFile(icon.dataset.fileId);
        else if (icon.dataset.window) openWindow(icon.dataset.window);
    };
    icon.addEventListener("dblclick", openIcon);
    icon.addEventListener("keydown", (event) => {
        if (event.key === "Enter") openIcon();
    });

    icon.addEventListener("pointerdown", (event) => {
        if (event.button !== 0) return;
        const startX = event.clientX;
        const startY = event.clientY;
        const startLeft = icon.offsetLeft;
        const startTop = icon.offsetTop;
        moved = false;
        icon.setPointerCapture(event.pointerId);
        const move = (moveEvent) => {
            const deltaX = moveEvent.clientX - startX;
            const deltaY = moveEvent.clientY - startY;
            if (!moved && Math.hypot(deltaX, deltaY) > 6) moved = true;
            if (!moved) return;
            moveEvent.preventDefault();
            const nextX = Math.min(Math.max(0, startLeft + deltaX), Math.max(0, desktop.clientWidth - icon.offsetWidth));
            const nextY = Math.min(Math.max(0, startTop + deltaY), Math.max(0, desktop.clientHeight - icon.offsetHeight));
            icon.style.left = `${nextX}px`;
            icon.style.top = `${nextY}px`;
            const isVirtualFile = Boolean(icon.dataset.fileId);
            recycleDesktop.classList.toggle("drop-target", isVirtualFile && isPointOverRecycle(moveEvent.clientX, moveEvent.clientY));
            filesDesktop.classList.toggle("drop-target-folder", isVirtualFile && isPointOverRecycle(moveEvent.clientX, moveEvent.clientY) === false && isPointOverElement(filesDesktop, moveEvent.clientX, moveEvent.clientY));
        };
        const stop = (stopEvent) => {
            icon.removeEventListener("pointermove", move);
            icon.removeEventListener("pointerup", stop);
            icon.removeEventListener("pointercancel", stop);
            recycleDesktop.classList.remove("drop-target");
            filesDesktop.classList.remove("drop-target-folder");
            if (!moved) return;
            icon.dataset.justDragged = "true";
            if (icon.dataset.fileId && isPointOverRecycle(stopEvent.clientX, stopEvent.clientY)) {
                moveFileToTrash(icon.dataset.fileId);
                return;
            }
            if (icon.dataset.fileId && isPointOverElement(filesDesktop, stopEvent.clientX, stopEvent.clientY)) {
                moveFileToFolder(icon.dataset.fileId);
                return;
            }
            const freePosition = findAvailableGridPosition(positionId, icon.offsetLeft, icon.offsetTop);
            setDesktopPosition(positionId, freePosition.x, freePosition.y);
            icon.style.left = `${desktopPositions[positionId].x}px`;
            icon.style.top = `${desktopPositions[positionId].y}px`;
        };
        icon.addEventListener("pointermove", move);
        icon.addEventListener("pointerup", stop);
        icon.addEventListener("pointercancel", stop);
    });

    icon.addEventListener("contextmenu", (event) => {
        event.preventDefault();
        document.querySelectorAll(".desktop-icon").forEach((item) => item.classList.remove("selected"));
        icon.classList.add("selected");
        showContextMenu(icon, event.clientX, event.clientY);
    });
}

function renderVirtualDesktop() {
    virtualDesktopFiles.replaceChildren();
    desktopFiles().forEach((file, index) => {
        const icon = document.createElement("button");
        icon.type = "button";
        icon.className = "desktop-icon virtual-file-icon";
        icon.dataset.fileId = file.id;
        icon.dataset.desktopId = `file:${file.id}`;
        icon.innerHTML = `<span class="app-icon" aria-hidden="true">${fileIcon(file)}</span><span></span>`;
        icon.querySelector("span:last-child").textContent = file.name;
        virtualDesktopFiles.append(icon);
        const fallback = { x: 252 + (Math.floor(index / 4) * 118), y: 16 + ((index % 4) * 116) };
        installDesktopIcon(icon, fallback);
    });
}

function createFileRow(file, inRecycle = false) {
    const row = document.createElement("div");
    row.className = "file-row";
    row.innerHTML = `<span class="file-row-icon" aria-hidden="true">${fileIcon(file)}</span><div class="file-row-main"><span class="file-row-name"></span><span class="file-row-meta"></span></div><div class="file-row-actions"></div>`;
    row.querySelector(".file-row-name").textContent = file.name;
    row.querySelector(".file-row-meta").textContent = `${fileKindLabel(file)} · ${formatDate(file.updatedAt)}`;
    const actions = row.querySelector(".file-row-actions");
    if (inRecycle) {
        const restore = document.createElement("button");
        restore.type = "button";
        restore.textContent = "Restaurar";
        restore.addEventListener("click", () => restoreFile(file.id));
        actions.append(restore);
    } else {
        const open = document.createElement("button");
        open.type = "button";
        open.textContent = "Abrir";
        open.addEventListener("click", () => openVirtualFile(file.id));
        const trash = document.createElement("button");
        trash.type = "button";
        trash.textContent = "Excluir";
        trash.addEventListener("click", () => moveFileToTrash(file.id));
        const move = document.createElement("button");
        move.type = "button";
        move.textContent = file.location === "files" ? "Área de trabalho" : "Meus Arquivos";
        move.addEventListener("click", () => file.location === "files" ? moveFileToDesktop(file.id) : moveFileToFolder(file.id));
        actions.append(open, move, trash);
    }
    return row;
}

function renderFileLists() {
    const visibleFiles = folderFiles();
    const trashedFiles = virtualFiles.filter((file) => file.trashed);
    fileManagerItems.replaceChildren();
    if (visibleFiles.length === 0) {
        const empty = document.createElement("p");
        empty.className = "file-list-empty";
        empty.textContent = "Esta pasta está vazia. Arraste um arquivo da área de trabalho para Meus Arquivos.";
        fileManagerItems.append(empty);
    } else {
        visibleFiles.forEach((file) => fileManagerItems.append(createFileRow(file)));
    }
    recycleItems.replaceChildren();
    recycleMessage.textContent = trashedFiles.length ? `${trashedFiles.length} arquivo(s) na Lixeira.` : "A lixeira está vazia.";
    trashedFiles.forEach((file) => recycleItems.append(createFileRow(file, true)));
    emptyRecycleButton.disabled = trashedFiles.length === 0;
}

function openVirtualFile(fileId) {
    const file = virtualFiles.find((item) => item.id === fileId && !item.trashed);
    if (!file) return;
    if (file.type === "note") {
        noteText.value = file.content;
        noteState.name = file.name;
        noteState.destination = "xp";
        noteState.virtualId = file.id;
        noteState.handle = null;
        updateNoteTitle();
        setNoteStatus(`Editando arquivo do Windows XP: ${file.name}`);
        openWindow("notepadWindow");
        noteText.focus();
        return;
    }
    const title = document.getElementById("fileViewerTitle");
    const viewer = document.getElementById("fileViewerContent");
    title.textContent = file.name;
    viewer.replaceChildren();
    if (file.type === "paint") {
        const image = document.createElement("img");
        image.className = "file-viewer-image";
        image.src = file.content;
        image.alt = `Imagem salva: ${file.name}`;
        viewer.append(image);
    } else {
        const preview = document.createElement("div");
        preview.className = "pdf-preview";
        preview.textContent = file.content || "Documento PDF sem conteúdo textual.";
        viewer.append(preview);
    }
    openWindow("fileViewerWindow");
}

// Aplicativos e atalhos do menu Iniciar.
document.querySelectorAll(".desktop-icon[data-desktop-id]").forEach((icon) => {
    installDesktopIcon(icon, defaultPositions[icon.dataset.desktopId] || { x: 16, y: 16 });
});
applySavedDesktopLabels();

contextOpen.addEventListener("click", () => {
    if (!contextTarget) return;
    if (contextTarget.dataset.fileId) openVirtualFile(contextTarget.dataset.fileId);
    else if (contextTarget.dataset.window) openWindow(contextTarget.dataset.window);
    hideContextMenu();
});
contextRename.addEventListener("click", () => {
    renameContextTarget();
    hideContextMenu();
});
contextMoveToFiles.addEventListener("click", () => {
    if (contextTarget?.dataset.fileId) moveFileToFolder(contextTarget.dataset.fileId);
    hideContextMenu();
});
contextDelete.addEventListener("click", () => {
    if (contextTarget?.dataset.fileId && window.confirm(`Enviar “${getIconLabel(contextTarget)}” para a Lixeira?`)) moveFileToTrash(contextTarget.dataset.fileId);
    hideContextMenu();
});
document.addEventListener("pointerdown", (event) => {
    if (!contextMenu.hidden && !contextMenu.contains(event.target)) hideContextMenu();
});
document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !contextMenu.hidden) hideContextMenu();
});

document.querySelectorAll(".itemIniciar[data-window]").forEach((item) => item.addEventListener("click", () => openWindow(item.dataset.window)));
quickLaunchButtons.forEach((button) => button.addEventListener("click", () => {
    const target = document.getElementById(button.dataset.window);
    if (target && !target.hidden && target.classList.contains("active-window")) minimizeWindow(target);
    else openWindow(button.dataset.window);
}));
startButton.addEventListener("click", (event) => {
    event.stopPropagation();
    startMenu.hidden = !startMenu.hidden;
    startButton.setAttribute("aria-expanded", String(!startMenu.hidden));
});
document.addEventListener("pointerdown", (event) => {
    if (!startMenu.hidden && !startMenu.contains(event.target) && !startButton.contains(event.target)) closeStartMenu();
});
appWindows.forEach((windowElement) => {
    windowElement.addEventListener("pointerdown", () => bringToFront(windowElement));
    windowElement.querySelector('[data-action="close"]')?.addEventListener("click", () => closeWindow(windowElement));
    windowElement.querySelector('[data-action="minimize"]')?.addEventListener("click", () => minimizeWindow(windowElement));
    installWindowDragging(windowElement);
});

emptyRecycleButton.addEventListener("click", () => {
    const count = virtualFiles.filter((file) => file.trashed).length;
    if (!count || !window.confirm(`Esvaziar a Lixeira e apagar ${count} arquivo(s) definitivamente?`)) return;
    const deletedIds = new Set(virtualFiles.filter((file) => file.trashed).map((file) => file.id));
    virtualFiles = virtualFiles.filter((file) => !file.trashed);
    deletedIds.forEach((fileId) => delete desktopPositions[`file:${fileId}`]);
    saveVirtualFiles();
    saveDesktopPositions();
    renderVirtualDesktop();
    renderFileLists();
});

// Bloco de Notas e Paint.
const noteText = document.getElementById("notepadText");
const noteStatus = document.getElementById("noteStatus");
const noteState = { handle: null, name: "Sem título.txt", destination: "machine", virtualId: null };
const canvas = document.getElementById("paintCanvas");
const context = canvas.getContext("2d");
const paintColor = document.getElementById("paintColor");
const paintSize = document.getElementById("paintSize");
const paintStatus = document.getElementById("paintStatus");
const eraserButton = document.getElementById("eraserCanvas");
const undoButton = document.getElementById("undoCanvas");
const paintState = { handle: null, name: "Desenho sem título.png", destination: "machine", virtualId: null, eraser: false, history: [] };
let drawing = false;

function setNoteStatus(message) { noteStatus.textContent = message; }
function setPaintStatus(message) { paintStatus.textContent = message; }
function updateNoteTitle() { document.querySelector("#notepadWindow .window-titlebar > span").textContent = `${noteState.name} - Bloco de Notas`; }

try { noteText.value = localStorage.getItem(STORAGE_KEYS.note) || ""; } catch { setNoteStatus("Armazenamento local indisponível"); }
document.getElementById("newNote").addEventListener("click", () => {
    if (noteText.value && !window.confirm("Criar um novo documento? Salve o texto atual antes de continuar.")) return;
    noteText.value = "";
    Object.assign(noteState, { handle: null, name: "Sem título.txt", destination: "machine", virtualId: null });
    updateNoteTitle();
    setNoteStatus("Novo documento");
});
document.getElementById("clearNote").addEventListener("click", () => { noteText.value = ""; setNoteStatus("Documento limpo"); noteText.focus(); });
noteText.addEventListener("input", () => {
    setNoteStatus("Alterações não salvas em arquivo");
    try { localStorage.setItem(STORAGE_KEYS.note, noteText.value); } catch { /* rascunho opcional */ }
});

function fillCanvasWhite() { context.save(); context.fillStyle = "#fff"; context.fillRect(0, 0, canvas.width, canvas.height); context.restore(); }
function rememberCanvas() { if (paintState.history.length === 15) paintState.history.shift(); paintState.history.push(canvas.toDataURL("image/png")); undoButton.disabled = false; }
function canvasPoint(event) { const rect = canvas.getBoundingClientRect(); return { x: (event.clientX - rect.left) * (canvas.width / rect.width), y: (event.clientY - rect.top) * (canvas.height / rect.height) }; }
canvas.addEventListener("pointerdown", (event) => { drawing = true; rememberCanvas(); canvas.setPointerCapture(event.pointerId); const point = canvasPoint(event); context.beginPath(); context.moveTo(point.x, point.y); });
canvas.addEventListener("pointermove", (event) => { if (!drawing) return; const point = canvasPoint(event); context.strokeStyle = paintState.eraser ? "#fff" : paintColor.value; context.lineWidth = Number(paintSize.value); context.lineCap = "round"; context.lineJoin = "round"; context.lineTo(point.x, point.y); context.stroke(); });
function stopDrawing() { drawing = false; context.closePath(); }
canvas.addEventListener("pointerup", stopDrawing);
canvas.addEventListener("pointercancel", stopDrawing);
eraserButton.addEventListener("click", () => { paintState.eraser = !paintState.eraser; eraserButton.classList.toggle("is-active", paintState.eraser); eraserButton.setAttribute("aria-pressed", String(paintState.eraser)); setPaintStatus(paintState.eraser ? "Borracha ativada" : "Pincel ativado"); });
undoButton.addEventListener("click", () => { const previous = paintState.history.pop(); if (!previous) return; const image = new Image(); image.onload = () => { context.clearRect(0, 0, canvas.width, canvas.height); context.drawImage(image, 0, 0); undoButton.disabled = paintState.history.length === 0; setPaintStatus("Último traço desfeito"); }; image.src = previous; });
document.getElementById("clearCanvas").addEventListener("click", () => { rememberCanvas(); fillCanvasWhite(); setPaintStatus("Tela limpa"); });
fillCanvasWhite();
undoButton.disabled = true;

// Salvar como: máquina atual ou sistema fictício.
const saveDialog = document.getElementById("saveDialog");
const saveForm = document.getElementById("saveForm");
const saveFileName = document.getElementById("saveFileName");
const saveFileType = document.getElementById("saveFileType");
const saveDestination = document.getElementById("saveDestination");
const saveFileHint = document.getElementById("saveFileHint");
let pendingSaveKind = null;
let pendingSaveMode = "saveAs";
const saveConfigurations = {
    note: { title: "Salvar como - Bloco de Notas", state: noteState, types: [
        { label: "Documento de Texto (*.txt)", extension: ".txt", mime: "text/plain" }, { label: "Markdown (*.md)", extension: ".md", mime: "text/markdown" }, { label: "Página HTML (*.html)", extension: ".html", mime: "text/html" }, { label: "Folha de Estilos (*.css)", extension: ".css", mime: "text/css" }, { label: "Arquivo JavaScript (*.js)", extension: ".js", mime: "text/javascript" }, { label: "Documento PDF (*.pdf)", extension: ".pdf", mime: "application/pdf" }
    ], setStatus: setNoteStatus, afterSave: updateNoteTitle },
    paint: { title: "Salvar como - Paint", state: paintState, types: [
        { label: "Imagem PNG (*.png)", extension: ".png", mime: "image/png" }, { label: "Imagem JPEG (*.jpg)", extension: ".jpg", mime: "image/jpeg" }
    ], setStatus: setPaintStatus, afterSave: () => undefined }
};

function ensureExtension(name, extension) { const base = (name.trim() || "Sem título").replace(/[\\/:*?"<>|]+/g, "-"); return base.toLowerCase().endsWith(extension) ? base : `${base}${extension}`; }
function selectedSaveType(kind) { const config = saveConfigurations[kind]; return config.types.find((type) => type.extension === saveFileType.value) || config.types[0]; }
function createSimplePdf(text) {
    const clean = String(text).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[\\()]/g, "\\$&").replace(/[^\x20-\x7E\n]/g, "?");
    const lines = clean.split(/\r?\n/).flatMap((line) => line.match(/.{1,82}(?:\s|$)|.{1,82}/g) || [""]);
    const content = ["BT /F1 12 Tf 50 790 Td 16 TL", ...lines.map((line) => `(${line.trimEnd()}) Tj T*`), "ET"].join("\n");
    const objects = ["<< /Type /Catalog /Pages 2 0 R >>", "<< /Type /Pages /Kids [3 0 R] /Count 1 >>", "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>", "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>", `<< /Length ${content.length} >>\nstream\n${content}\nendstream`];
    let output = "%PDF-1.4\n";
    const offsets = [0];
    objects.forEach((object, index) => { offsets.push(output.length); output += `${index + 1} 0 obj\n${object}\nendobj\n`; });
    const xref = output.length;
    output += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.slice(1).map((offset) => `${String(offset).padStart(10, "0")} 00000 n `).join("\n")}\ntrailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
    return new Blob([output], { type: "application/pdf" });
}
function canvasBlob(type) { return new Promise((resolve, reject) => canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("Não foi possível preparar a imagem.")), type.mime, 0.92)); }
function createBlob(kind, type) { if (kind === "paint") return canvasBlob(type); if (type.extension === ".pdf") return Promise.resolve(createSimplePdf(noteText.value)); return Promise.resolve(new Blob([noteText.value], { type: `${type.mime};charset=utf-8` })); }
function openSaveDialog(kind, mode = "saveAs") {
    const config = saveConfigurations[kind];
    pendingSaveKind = kind; pendingSaveMode = mode;
    document.getElementById("saveDialogTitle").textContent = config.title;
    saveFileType.replaceChildren(...config.types.map((type) => { const option = document.createElement("option"); option.value = type.extension; option.textContent = type.label; return option; }));
    const initialType = config.types.find((type) => config.state.name.toLowerCase().endsWith(type.extension)) || config.types[0];
    saveFileType.value = initialType.extension;
    saveFileName.value = config.state.name;
    saveDestination.value = config.state.destination;
    saveFileHint.textContent = saveDestination.value === "xp" ? "O arquivo ficará na área de trabalho do Windows XP fictício." : "Na próxima janela, escolha a Área de Trabalho e confirme Salvar.";
    saveDialog.hidden = false;
    bringToFront(saveDialog);
    requestAnimationFrame(() => saveFileName.select());
}
function closeSaveDialog() { saveDialog.hidden = true; pendingSaveKind = null; }
async function saveBlobToMachine(blob, fileName, type) {
    if ("showSaveFilePicker" in window && window.isSecureContext) {
        try { const handle = await window.showSaveFilePicker({ suggestedName: fileName, types: [{ description: type.label, accept: { [type.mime]: [type.extension] } }] }); const writable = await handle.createWritable(); await writable.write(blob); await writable.close(); return { handle, picker: true }; } catch (error) { if (error.name === "AbortError") return null; throw error; }
    }
    const link = document.createElement("a"); link.href = URL.createObjectURL(blob); link.download = fileName; link.click(); setTimeout(() => URL.revokeObjectURL(link.href), 1000); return { handle: null, picker: false };
}
function saveToVirtualDesktop(kind, fileName, type, forceNew) {
    const config = saveConfigurations[kind];
    const state = config.state;
    let file = !forceNew && state.destination === "xp" ? virtualFiles.find((item) => item.id === state.virtualId && !item.trashed) : null;
    if (!file) { file = { id: generateId(), createdAt: Date.now(), trashed: false, location: "desktop" }; virtualFiles.push(file); }
    file.name = fileName;
    file.type = kind === "paint" ? "paint" : type.extension === ".pdf" ? "pdf" : "note";
    file.mime = type.mime;
    file.content = kind === "paint" ? canvas.toDataURL(type.mime, 0.92) : noteText.value;
    file.updatedAt = Date.now();
    state.destination = "xp"; state.virtualId = file.id; state.handle = null; state.name = fileName;
    saveVirtualFiles(); renderVirtualDesktop(); renderFileLists(); config.afterSave(); config.setStatus(`Salvo no Windows XP: ${fileName}`);
}
async function saveWithCurrentTarget(kind) {
    const config = saveConfigurations[kind];
    const state = config.state;
    if (state.destination === "xp" && state.virtualId) { const type = config.types.find((item) => state.name.toLowerCase().endsWith(item.extension)) || config.types[0]; saveToVirtualDesktop(kind, state.name, type, false); return; }
    if (!state.handle) { openSaveDialog(kind, "save"); return; }
    try { const type = config.types.find((item) => state.name.toLowerCase().endsWith(item.extension)) || config.types[0]; const blob = await createBlob(kind, type); const writable = await state.handle.createWritable(); await writable.write(blob); await writable.close(); config.setStatus(`Salvo: ${state.name}`); } catch (error) { state.handle = null; config.setStatus("Escolha o local para salvar novamente."); openSaveDialog(kind, "save"); }
}
saveFileType.addEventListener("change", () => { if (pendingSaveKind) saveFileName.value = ensureExtension(saveFileName.value, selectedSaveType(pendingSaveKind).extension); });
saveDestination.addEventListener("change", () => { saveFileHint.textContent = saveDestination.value === "xp" ? "O arquivo ficará na área de trabalho do Windows XP fictício." : "Na próxima janela, escolha a Área de Trabalho e confirme Salvar."; });
saveForm.addEventListener("submit", async (event) => {
    event.preventDefault(); if (!pendingSaveKind) return;
    const kind = pendingSaveKind; const config = saveConfigurations[kind]; const type = selectedSaveType(kind); const fileName = ensureExtension(saveFileName.value, type.extension); const destination = saveDestination.value;
    try {
        if (destination === "xp") { saveToVirtualDesktop(kind, fileName, type, pendingSaveMode === "saveAs"); closeSaveDialog(); return; }
        const blob = await createBlob(kind, type); const result = await saveBlobToMachine(blob, fileName, type); if (!result) return;
        Object.assign(config.state, { name: fileName, handle: result.handle, destination: "machine", virtualId: null }); config.afterSave(); config.setStatus(result.picker ? `Salvo no computador: ${fileName}` : `Download criado: ${fileName}`); closeSaveDialog();
    } catch (error) { saveFileHint.textContent = "Não foi possível salvar. Tente novamente."; console.error("Falha ao salvar o arquivo.", error); }
});
document.getElementById("closeSaveDialog").addEventListener("click", closeSaveDialog);
document.getElementById("cancelSaveDialog").addEventListener("click", closeSaveDialog);
document.getElementById("saveNote").addEventListener("click", () => saveWithCurrentTarget("note"));
document.getElementById("saveAsNote").addEventListener("click", () => openSaveDialog("note", "saveAs"));
document.getElementById("savePaint").addEventListener("click", () => saveWithCurrentTarget("paint"));
document.getElementById("saveAsPaint").addEventListener("click", () => openSaveDialog("paint", "saveAs"));

window.addEventListener("keydown", (event) => { if (event.key === "Escape") { if (!saveDialog.hidden) closeSaveDialog(); else closeStartMenu(); } });
window.addEventListener("resize", () => document.querySelectorAll(".desktop-icon[data-desktop-id]").forEach((icon) => setDesktopPosition(icon.dataset.desktopId, icon.offsetLeft, icon.offsetTop)));
updateNoteTitle();
renderVirtualDesktop();
renderFileLists();
updateOpenIndicators();
updateClock();
setInterval(updateClock, 1000);
