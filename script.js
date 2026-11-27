
"use strict";

/* =========================
   CONFIGURATION
========================= */

const YEAR = 2026;

const TIMEZONE = "America/Toronto";

const STORAGE_KEY = "cabinet-secrets-" + YEAR;

const PREVIEW =
    new URLSearchParams(window.location.search)
    .get("preview") === "1";

/* Dimensions de référence du visuel */

const IMAGE_WIDTH = 1169;
const IMAGE_HEIGHT = 1279;

/*
   Compartiments :
   numéro, x, y, largeur, hauteur

   Coordonnées adaptées à la nouvelle image.
*/

const zones = [
    [1, 296, 417, 98, 87],
    [2, 405, 449, 143, 77],
    [3, 562, 447, 215, 79],
    [4, 787, 420, 94, 106],

    [5, 288, 512, 108, 92],
    [6, 404, 534, 111, 105],
    [7, 526, 534, 221, 101],
    [8, 755, 537, 130, 94],

    [9, 287, 612, 109, 98],
    [10, 405, 644, 155, 80],
    [11, 573, 642, 191, 69],
    [12, 775, 636, 110, 84],

    [13, 288, 718, 108, 157],
    [14, 407, 733, 151, 85],
    [15, 591, 720, 171, 92],
    [16, 776, 726, 110, 91],

    [17, 286, 880, 110, 85],
    [18, 406, 825, 51, 143],
    [19, 704, 821, 65, 115],
    [20, 777, 825, 110, 112],

    [21, 289, 974, 92, 88],
    [22, 389, 975, 70, 89],
    [23, 702, 949, 185, 108],
    [24, 473, 830, 213, 221]
];

/* =========================
   VARIABLES
========================= */

const $ = id => document.getElementById(id);

let secrets = [];

let loaded = false;

let opened = [];

try {
    const saved = JSON.parse(
        localStorage.getItem(STORAGE_KEY) || "[]"
    );

    if (Array.isArray(saved)) {
        opened = [...new Set(
            saved.filter(
                n => Number.isInteger(n) &&
                n >= 1 && n <= 24
            )
        )];
    }
} catch {}

/* =========================
   DATE DU QUÉBEC
========================= */

function quebecDate() {

    const parts = new Intl.DateTimeFormat(
        "en-CA",
        {
            timeZone: TIMEZONE,
            year: "numeric",
            month: "numeric",
            day: "numeric"
        }
    ).formatToParts(new Date());

    const result = {};

    parts.forEach(part => {
        if (part.type !== "literal") {
            result[part.type] = Number(part.value);
        }
    });

    return result;
}

function unlocked(day) {

    if (PREVIEW) return true;

    const date = quebecDate();

    if (date.year > YEAR) return true;
    if (date.year < YEAR) return false;

    return date.month === 12 &&
           date.day >= day;
}

/* =========================
   CRÉATION DES ZONES
========================= */

function createDoors() {

    zones.forEach(([day, x, y, w, h]) => {

        const button =
            document.createElement("button");

        button.type = "button";
        button.className = "door";
        button.dataset.day = day;

        button.style.left =
            (x / IMAGE_WIDTH * 100) + "%";

        button.style.top =
            (y / IMAGE_HEIGHT * 100) + "%";

        button.style.width =
            (w / IMAGE_WIDTH * 100) + "%";

        button.style.height =
            (h / IMAGE_HEIGHT * 100) + "%";

        button.setAttribute(
            "aria-label",
            "Compartiment du " + day + " décembre"
        );

        button.addEventListener(
            "click",
            () => openSecret(day)
        );

        $("cabinet").appendChild(button);

    });
}

/* =========================
   ÉTAT DES COMPARTIMENTS
========================= */

function refreshDoors() {

    const date = quebecDate();

    document.querySelectorAll(".door")
        .forEach(button => {

            const day = Number(button.dataset.day);

            const today =
                !PREVIEW &&
                date.year === YEAR &&
                date.month === 12 &&
                date.day === day;

            button.classList.toggle(
                "today", today
            );

            button.classList.toggle(
                "available", unlocked(day)
            );

            button.classList.toggle(
                "opened", opened.includes(day)
            );

        });

    updateProgress();
    updateStatus();
}

function updateStatus() {

    if (!loaded) return;

    const date = quebecDate();

    if (PREVIEW) {

        $("status").textContent =
            "Mode prévisualisation — 24 secrets";

    } else if (!unlocked(1)) {

        $("status").textContent =
            "Le mystère commence le 1er décembre.";

    } else if (
        date.year > YEAR ||
        date.day > 24
    ) {

        $("status").textContent =
            "Les 24 secrets t'attendent.";

    } else {

        $("status").textContent =
            "Aujourd'hui, le secret du " +
            date.day +
            " décembre se dévoile.";

    }
}

function updateProgress() {

    $("progression").textContent =
        opened.length +
        " / 24 secrets découverts";

    $("progress-bar").style.width =
        (opened.length / 24 * 100) + "%";
}

/* =========================
   LIENS ET MÉDIAS
========================= */

function safeURL(value) {

    if (!value) return null;

    try {

        const url = new URL(
            value,
            window.location.href
        );

        if (
            url.protocol === "https:" ||
            url.protocol === "http:"
        ) {
            return url.href;
        }

    } catch {}

    return null;
}

function addMedia(item) {

    const container = $("secret-media");

    container.replaceChildren();

    if (safeURL(item.image)) {

        const img = document.createElement("img");

        img.src = safeURL(item.image);
        img.alt = item.title || "Découverte";

        container.appendChild(img);
    }

    if (safeURL(item.audio)) {

        const audio =
            document.createElement("audio");

        audio.src = safeURL(item.audio);
        audio.controls = true;
        audio.preload = "metadata";

        container.appendChild(audio);
    }

    if (safeURL(item.video)) {

        const video =
            document.createElement("video");

        video.src = safeURL(item.video);
        video.controls = true;
        video.playsInline = true;
        video.preload = "metadata";

        container.appendChild(video);
    }

    function addLink(value, label) {

        const url = safeURL(value);

        if (!url) return;

        const link = document.createElement("a");

        link.href = url;
        link.textContent = label;
        link.className = "gold-button";
        link.target = "_blank";
        link.rel = "noopener noreferrer";

        const paragraph =
            document.createElement("p");

        paragraph.appendChild(link);
        container.appendChild(paragraph);
    }

    addLink(
        item.stl,
        "Découvrir la création 3D"
    );

    addLink(
        item.link,
        item.linkLabel || "Poursuivre la découverte"
    );
}

/* =========================
   OUVERTURE D'UN SECRET
========================= */

function openSecret(day) {

    const modal = $("secret-modal");

    $("secret-date").textContent =
        day + " décembre";

    $("secret-media").replaceChildren();

    if (!unlocked(day)) {

        $("secret-title").textContent =
            "Le mystère demeure...";

        $("secret-text").textContent =
            "Chaque secret a son moment.\n\n" +
            "Ce compartiment se dévoilera le " +
            day + " décembre, à minuit.";

    } else if (!loaded) {

        $("secret-title").textContent =
            "Un instant de patience";

        $("secret-text").textContent =
            "Les découvertes sont en cours de chargement ou momentanément indisponibles.";

    } else {

        const item = secrets.find(
            secret => secret.day === day
        );

        if (!item || !item.published) {

            $("secret-title").textContent =
                "Encore un peu de patience";

            $("secret-text").textContent =
                "Ce secret est toujours en préparation.";

        } else {

            $("secret-title").textContent =
                item.title || "Une découverte";

            $("secret-text").textContent =
                item.text || "";

            addMedia(item);

            if (!PREVIEW && !opened.includes(day)) {

                opened.push(day);

                try {
                    localStorage.setItem(
                        STORAGE_KEY,
                        JSON.stringify(opened)
                    );
                } catch {}

                refreshDoors();
            }
        }
    }

    if (!modal.open) {
        modal.showModal();
    }
}

/* =========================
   FERMETURE
========================= */

function closeSecret() {
    $("secret-modal").close();
}

$("close-modal").addEventListener(
    "click", closeSecret
);

$("return-button").addEventListener(
    "click", closeSecret
);

$("secret-modal").addEventListener(
    "click",
    event => {
        if (event.target === $("secret-modal")) {
            closeSecret();
        }
    }
);

$("secret-modal").addEventListener(
    "close",
    () => {
        $("secret-media").replaceChildren();
    }
);

/* =========================
   CHARGEMENT DES CONTENUS
========================= */

async function loadSecrets() {

    try {

        const response = await fetch(
            "secrets.json",
            { cache: "no-store" }
        );

        if (!response.ok) {
            throw new Error("Fichier indisponible");
        }

        const data = await response.json();

        if (!Array.isArray(data)) {
            throw new Error("Format invalide");
        }

        secrets = data;
        loaded = true;

        refreshDoors();

    } catch {

        $("status").textContent =
            "Les secrets sont momentanément indisponibles.";

    }
}

/* =========================
   INITIALISATION
========================= */

createDoors();
refreshDoors();
loadSecrets();

setInterval(refreshDoors, 30000);
