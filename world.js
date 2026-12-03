
/* =========================================
   AEROLAB — WORLD MAP
   Arquivo: world.js
========================================= */

/* ===== FONTES DE DADOS ===== */

const GEOJSON_URL =
    "https://raw.githubusercontent.com/datasets/geo-countries/main/data/countries.geojson";

const COUNTRIES_URL =
    "https://raw.githubusercontent.com/mledoze/countries/master/countries.json";

// Fonte independente para população (Banco Mundial).
const POPULATION_URL =
    "https://proxy.cors.dev/https://api.worldbank.org/v2/country/all/indicator/SP.POP.TOTL?format=json&mrnev=1&per_page=20000";


/* ===== ELEMENTOS HTML ===== */

const loadingElement = document.getElementById("loading");

const infoHint = document.getElementById("infoHint");
const countryInfo = document.getElementById("countryInfo");

const countryName = document.getElementById("countryName");
const countryCapital = document.getElementById("countryCapital");
const countryPopulation = document.getElementById("countryPopulation");
const countryRegion = document.getElementById("countryRegion");
const countryFlag = document.getElementById("countryFlag");

const countryArea = document.getElementById("countryArea");
const countrySubregion = document.getElementById("countrySubregion");
const countryExtra = document.getElementById("countryExtra");

const zoomInButton = document.getElementById("zoomIn");
const zoomOutButton = document.getElementById("zoomOut");


/* ===== VARIÁVEIS ===== */

let countriesLayer = null;
let countriesData = [];
let populationData = new Map();

let selectedLayer = null;
let selectedProperties = null;

const isDesktopPointer = window.matchMedia(
    "(hover: hover) and (pointer: fine)"
);


/* ===== MAPA ===== */

const map = L.map("map", {
    center: [20, 0],
    zoom: 1.4,

    zoomControl: false,

    dragging: false,
    scrollWheelZoom: false,
    doubleClickZoom: false,
    touchZoom: false,
    boxZoom: false,
    keyboard: false,

    minZoom: 1,
    maxZoom: 7,

    worldCopyJump: false
});


/* ===== ESTILO DOS PAÍSES ===== */

const countryStyle = {
    color: "#77717f",
    weight: 0.7,
    opacity: 0.8,
    fillColor: "#292432",
    fillOpacity: 0.9
};

function highlightStyle() {
    return {
        color: "#d9c5ff",
        weight: 1.5,
        opacity: 1,
        fillColor: "#8871a8",
        fillOpacity: 0.95
    };
}


/* ===== FORMATAÇÃO ===== */

function normalizeName(value) {
    return String(value || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "");
}

function formatNumber(value) {
    if (value === undefined || value === null || value === "") {
        return "Não disponível";
    }

    return Number(value).toLocaleString("pt-BR");
}

function formatArea(value) {
    if (value === undefined || value === null || value === "") {
        return "Não disponível";
    }

    return `${Number(value).toLocaleString("pt-BR")} km²`;
}


/* ===== IDENTIFICAÇÃO DOS PAÍSES ===== */

function nameFrom(properties) {
    return (
        properties.ADMIN ||
        properties.name ||
        properties.NAME ||
        properties.NAME_EN ||
        properties.formal_en ||
        "País desconhecido"
    );
}

function codeFrom(properties) {
    return (
        properties["ISO3166-1-Alpha-2"] ||
        properties.ISO_A2 ||
        properties.iso_a2 ||
        ""
    ).toUpperCase();
}


// Código ISO de três letras para consultar a população.

function code3From(properties) {
    return (
        properties["ISO3166-1-Alpha-3"] ||
        properties.ISO_A3 ||
        properties.iso_a3 ||
        ""
    ).toUpperCase();
}


function findCountry(properties) {
    const code = codeFrom(properties);

    // Procura pelo código ISO de duas letras.

    let result = countriesData.find(country =>
        country.cca2?.toUpperCase() === code
    );

    if (result) {
        return result;
    }

    // Procura pelo nome caso o código não corresponda.

    const geoName = normalizeName(nameFrom(properties));

    result = countriesData.find(country =>
        normalizeName(country.name?.common) === geoName ||
        normalizeName(country.name?.official) === geoName
    );

    return result || null;
}


/* ===== BUSCAR POPULAÇÃO ===== */

function findPopulation(properties, country) {

    // Primeiro utiliza o código ISO de três letras do mapa.

    let code3 = code3From(properties);

    // Se não encontrar, utiliza o código da base original.

    if (!code3 || code3 === "-99") {
        code3 = country?.cca3?.toUpperCase() || "";
    }

    if (!code3) {
        return null;
    }

    return populationData.get(code3) ?? null;
}


/* ===== EXIBIR INFORMAÇÕES ===== */

function showCountry(properties) {

    const country = findCountry(properties);

    selectedProperties = properties;

    if (infoHint) {
        infoHint.hidden = true;
    }

    if (countryInfo) {
        countryInfo.hidden = false;
    }

    const name = country?.name?.common || nameFrom(properties);

    if (countryName) {
        countryName.textContent = name;
    }

    if (countryCapital) {
        countryCapital.textContent =
            country?.capital?.[0] || "Não disponível";
    }

    // População consultada separadamente no Banco Mundial.

    if (countryPopulation) {

        const population = findPopulation(properties, country);

        countryPopulation.textContent =
            population !== null
                ? formatNumber(population)
                : "Não disponível";
    }

    if (countryRegion) {
        countryRegion.textContent =
            country?.region || "Não disponível";
    }

    if (countrySubregion) {
        countrySubregion.textContent =
            country?.subregion || "Não disponível";
    }

    if (countryArea) {
        countryArea.textContent = country
            ? formatArea(country.area)
            : "Não disponível";
    }

    if (countryExtra) {
        countryExtra.textContent =
            country?.name?.official || "Não disponível";
    }

    // Bandeira: imagem hospedada no FlagCDN.

    if (countryFlag) {

        if (country?.cca2) {

            countryFlag.src =
                `https://flagcdn.com/w80/${country.cca2.toLowerCase()}.png`;

            countryFlag.alt = `Bandeira de ${name}`;

            countryFlag.hidden = false;

        } else {

            countryFlag.removeAttribute("src");

            countryFlag.hidden = true;
        }
    }
}


/* ===== LIMPAR PAINEL ===== */

function resetCountryInfo() {

    if (infoHint) {
        infoHint.hidden = false;
    }

    if (countryInfo) {
        countryInfo.hidden = true;
    }

    selectedProperties = null;
}


/* ===== INTERAÇÃO COM O MAPA ===== */

function onEachCountry(feature, layer) {

    const properties = feature.properties || {};

    layer.on("mouseover", function () {

        if (!isDesktopPointer.matches) {
            return;
        }

        layer.setStyle(highlightStyle());

        layer.bringToFront();

        showCountry(properties);
    });

    layer.on("mouseout", function () {

        if (!isDesktopPointer.matches) {
            return;
        }

        countriesLayer.resetStyle(layer);

        resetCountryInfo();
    });

    layer.on("click", function () {

        if (selectedLayer && selectedLayer !== layer) {
            countriesLayer.resetStyle(selectedLayer);
        }

        selectedLayer = layer;

        layer.setStyle(highlightStyle());

        layer.bringToFront();

        showCountry(properties);
    });
}


/* ===== ENQUADRAR O MAPA ===== */

function fitWorld() {

    if (!countriesLayer) {
        return;
    }

    const width = window.innerWidth;

    let padding;
    let maxZoom;

    if (width <= 640) {

        padding = [12, 12];

        maxZoom = 1.45;

    } else if (width <= 900) {

        padding = [205, 35];

        maxZoom = 1.5;

    } else {

        padding = [310, 45];

        maxZoom = 1.65;
    }

    const bounds = countriesLayer.getBounds();

    if (bounds.isValid()) {

        map.fitBounds(bounds, {
            padding: padding,
            maxZoom: maxZoom,
            animate: false
        });
    }
}


/* ===== CARREGAR DADOS DOS PAÍSES ===== */

async function loadStatistics() {

    try {

        console.log("Carregando base de países...");

        const response = await fetch(COUNTRIES_URL);

        if (!response.ok) {
            throw new Error(
                `Erro HTTP ${response.status} ao carregar os países.`
            );
        }

        const data = await response.json();

        if (!Array.isArray(data)) {
            throw new Error(
                "A base de países retornou um formato inválido."
            );
        }

        countriesData = data;

        console.log(
            `Base carregada: ${countriesData.length} registros.`
        );

        // Atualiza o painel caso um país já esteja selecionado.

        if (selectedProperties) {
            showCountry(selectedProperties);
        }

    } catch (error) {

        console.error("Erro ao carregar os dados:", error);

        countriesData = [];
    }
}


/* ===== CARREGAR POPULAÇÃO ===== */

async function loadPopulation() {

    try {

        console.log("Carregando dados populacionais...");

        const response = await fetch(POPULATION_URL);

        if (!response.ok) {
            throw new Error(
                `Erro HTTP ${response.status} ao carregar a população.`
            );
        }

        const result = await response.json();

        if (!Array.isArray(result) || !Array.isArray(result[1])) {
            throw new Error(
                "Formato inválido na resposta do Banco Mundial."
            );
        }

        populationData.clear();

        result[1].forEach(item => {

            const code = item.countryiso3code?.toUpperCase();

            if (code && item.value !== null && item.value !== undefined) {

                populationData.set(code, item.value);
            }
        });

        console.log(
            `População carregada: ${populationData.size} registros.`
        );

        // Atualiza as informações do país selecionado.

        if (selectedProperties) {
            showCountry(selectedProperties);
        }

    } catch (error) {

        console.error("Erro ao carregar população:", error);

        populationData.clear();
    }
}


/* ===== CARREGAR MAPA ===== */

async function loadMap() {

    try {

        console.log("Carregando mapa...");

        const response = await fetch(GEOJSON_URL);

        if (!response.ok) {
            throw new Error(
                `Erro HTTP ${response.status} ao carregar o mapa.`
            );
        }

        const geojson = await response.json();

        countriesLayer = L.geoJSON(geojson, {

            style: countryStyle,

            onEachFeature: onEachCountry

        }).addTo(map);

        fitWorld();

        if (loadingElement) {
            loadingElement.style.display = "none";
        }

        map.invalidateSize();

        console.log("Mapa carregado com sucesso.");

    } catch (error) {

        console.error("Erro ao carregar o mapa:", error);

        if (loadingElement) {
            loadingElement.textContent =
                "Não foi possível carregar o mapa.";
        }
    }
}


/* ===== BOTÕES DE ZOOM ===== */

if (zoomInButton) {

    zoomInButton.addEventListener("click", function () {
        map.zoomIn();
    });
}

if (zoomOutButton) {

    zoomOutButton.addEventListener("click", function () {
        map.zoomOut();
    });
}


/* ===== REDIMENSIONAMENTO ===== */

let resizeTimeout;

window.addEventListener("resize", function () {

    clearTimeout(resizeTimeout);

    resizeTimeout = setTimeout(function () {

        map.invalidateSize();

        fitWorld();

    }, 200);
});


/* ===== INICIALIZAÇÃO ===== */

loadMap();

loadStatistics();

loadPopulation();
