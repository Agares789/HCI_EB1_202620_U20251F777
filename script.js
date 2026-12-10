"use strict";

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

const iconPaths = {
  trophy: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4Z"/><path d="M7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3"/>',
  user: '<circle cx="12" cy="7.5" r="3.5"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  left: '<path d="m15 6-6 6 6 6"/>',
  right: '<path d="m9 6 6 6-6 6"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
  book: '<path d="M12 6c-3-3-7-3-10-2v15c4-1 7-1 10 2 3-3 6-3 10-2V4c-3-1-7-1-10 2Zm0 0v15"/>',
  bell: '<path d="M18 8a6 6 0 1 0-12 0c0 7-1 7-3 9h18c-2-2-3-2-3-9ZM10 21h4"/>',
  compare: '<rect x="3" y="8" width="7" height="13" rx="1"/><rect x="14" y="3" width="7" height="18" rx="1"/>',
  check: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="m8 12 3 3 5-6"/>',
  chart: '<path d="M4 19h16M7 16v-5M12 16V7M17 16v-8"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  chat: '<path d="M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H9l-5 3V6Z"/>',
  refresh: '<path d="M20 11a8 8 0 1 0 2 5.3M20 4v7h-7"/>',
  eye: '<path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z"/><circle cx="12" cy="12" r="2.5"/>',
  star: '<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2l1.1-6.2L3 9.6l6.2-.9L12 3Z"/>',
  receipt: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3ZM9 8h6M9 12h6M9 16h4"/>',
  spark: '<path d="M12 2c1.5 6 4 8.5 10 10-6 1.5-8.5 4-10 10-1.5-6-4-8.5-10-10 6-1.5 8.5-4 10-10Z"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
};

function icon(name) {
  return `<span data-icon="${name}" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" focusable="false">${iconPaths[name] || ""}</svg></span>`;
}

for (const placeholder of $$("[data-icon]")) {
  placeholder.outerHTML = icon(placeholder.dataset.icon);
}

const currencyFmt = new Intl.NumberFormat("es-PE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const money = (amount) => `S/ ${currencyFmt.format(amount)}`;
const normalized = (value) => value.trim().toLocaleLowerCase("es").normalize("NFD").replace(/\p{Diacritic}/gu, "");
const escaped = (value) => String(value).replace(/[&<>"']/g, (char) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
}[char]));

function loadState(key, initial) {
  try {
    const stored = JSON.parse(localStorage.getItem(`betplay:${key}`));
    return stored ? { ...initial, ...stored } : initial;
  } catch {
    return initial;
  }
}

function persist(key, value) {
  try {
    localStorage.setItem(`betplay:${key}`, JSON.stringify(value));
  } catch {
    // Mantiene la sesión activa si el navegador restringe almacenamiento local.
  }
}

function delegate(root, eventName, selector, handler) {
  root.addEventListener(eventName, (event) => {
    const control = event.target.closest(selector);
    if (control && root.contains(control)) handler(control, event);
  });
}

function press(button, pressed) {
  button.setAttribute("aria-pressed", String(pressed));
}

function dateKey(date) {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
}

function localDate(key) {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function addDays(key, offset) {
  const date = localDate(key);
  date.setDate(date.getDate() + offset);
  return dateKey(date);
}

function shortDate(key) {
  return new Intl.DateTimeFormat("es-PE", { day: "numeric", month: "short" }).format(localDate(key));
}

const dialog = $("#dialog");
let dialogReturn = null;

function showDialog(title, content) {
  if (!dialog.open) dialogReturn = document.activeElement;
  $("#dialog-title").textContent = title;
  $("#dialog-body").innerHTML = content;
  if (!dialog.open) dialog.showModal();
  return $("#dialog-body");
}

dialog.addEventListener("close", () => {
  if (dialog.open) return;
  if (dialogReturn?.isConnected) dialogReturn.focus();
  dialogReturn = null;
});

function detailRows(rows) {
  return `<dl class="detail-data">${rows.map(([k, v]) => `<dt>${escaped(k)}</dt><dd>${escaped(v)}</dd>`).join("")}</dl>`;
}

function setSection(id) {
  for (const link of $$(".section-nav a")) {
    if (link.hash === `#${id}`) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  }
}

for (const link of $$(".section-nav a")) {
  link.addEventListener("click", (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const section = $(link.hash);
    if (!section) return;
    setSection(section.id);
    section.tabIndex = -1;
    section.focus({ preventScroll: true });
  });
}

const picker = $(".audience-picker");
document.addEventListener("click", (event) => {
  if (picker?.open && !picker.contains(event.target)) picker.open = false;
});
picker?.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && picker.open) {
    picker.open = false;
    $("summary", picker).focus();
  }
});

/* Datos deportivos compartidos */
const MATCHES = [
  {
    id: "ali-uni",
    sport: "Fútbol",
    league: "Liga 1 Perú",
    home: "Alianza Lima",
    away: "Universitario",
    status: "En vivo · 64'",
    score: "2 - 1",
    featured: true,
    daysAhead: 0,
    kickoff: "Hoy · 20:00",
    venue: "Estadio Alejandro Villanueva",
    stats: [
      { label: "Posesión (%)", a: 54, b: 46, unit: "%" },
      { label: "Remates al arco", a: 7, b: 5, unit: "" },
      { label: "Precisión de pases", a: 84, b: 79, unit: "%" },
      { label: "Tiros de esquina", a: 6, b: 4, unit: "" },
    ],
    extra: [
      ["Racha últimos 5 partidos", "Alianza: G-G-E-G-P · Universitario: G-E-G-G-E"],
      ["Goles esperados (xG)", "1.82 vs 1.24"],
      ["Tarjetas amarillas", "2 vs 3"],
    ],
  },
  {
    id: "rma-fcb",
    sport: "Fútbol",
    league: "LaLiga España",
    home: "Real Madrid",
    away: "FC Barcelona",
    status: "Hoy · 15:00",
    score: "Previa",
    featured: true,
    daysAhead: 1,
    kickoff: "Mañana · 15:00",
    venue: "Santiago Bernabéu",
    stats: [
      { label: "Posesión media (%)", a: 56, b: 61, unit: "%" },
      { label: "Goles por partido", a: 2.3, b: 2.1, unit: "" },
      { label: "Remates por partido", a: 16, b: 14, unit: "" },
      { label: "Efectividad en casa/visita", a: 82, b: 74, unit: "%" },
    ],
    extra: [
      ["Últimos 5 clásicos", "3 triunfos Madrid · 2 triunfos Barcelona"],
      ["Promedio de goles totales", "3.2 goles por encuentro"],
      ["Bajas confirmadas", "1 por equipo"],
    ],
  },
  {
    id: "lal-bos",
    sport: "Básquet",
    league: "NBA Temporada Regular",
    home: "LA Lakers",
    away: "Boston Celtics",
    status: "En vivo · Q3",
    score: "84 - 88",
    featured: true,
    daysAhead: 2,
    kickoff: "En 2 días · 21:30",
    venue: "Crypto.com Arena",
    stats: [
      { label: "Tiros de campo (%)", a: 48, b: 51, unit: "%" },
      { label: "Triples anotados", a: 11, b: 15, unit: "" },
      { label: "Rebotes totales", a: 36, b: 39, unit: "" },
      { label: "Asistencias", a: 22, b: 26, unit: "" },
    ],
    extra: [
      ["Puntos en la pintura", "44 vs 38"],
      ["Pérdidas de balón", "9 vs 7"],
      ["Ritmo proyectado", "224 puntos totales"],
    ],
  },
  {
    id: "alc-sin",
    sport: "Tenis",
    league: "ATP Masters 1000",
    home: "C. Alcaraz",
    away: "J. Sinner",
    status: "Set 2 · 4-3",
    score: "6-4, 4-3",
    featured: true,
    daysAhead: 3,
    kickoff: "En 3 días · 11:00",
    venue: "Pista Central",
    stats: [
      { label: "1er servicio (%)", a: 68, b: 72, unit: "%" },
      { label: "Aces", a: 8, b: 11, unit: "" },
      { label: "Puntos ganadores", a: 29, b: 26, unit: "" },
      { label: "Quiebres convertidos", a: 3, b: 2, unit: "" },
    ],
    extra: [
      ["Errores no forzados", "18 vs 15"],
      ["Efectividad en la red", "76% vs 69%"],
      ["Historial directo", "6 - 5"],
    ],
  },
  {
    id: "t1-geng",
    sport: "eSports",
    league: "LCK Cup · LoL",
    home: "T1",
    away: "Gen.G",
    status: "Mapa 2",
    score: "1 - 0",
    featured: false,
    daysAhead: 4,
    kickoff: "En 4 días · 05:00",
    venue: "LoL Park Seúl",
    stats: [
      { label: "Control de objetivos (%)", a: 64, b: 36, unit: "%" },
      { label: "Eliminaciones", a: 16, b: 11, unit: "" },
      { label: "Torres destruidas", a: 8, b: 4, unit: "" },
      { label: "Oro por minuto (K)", a: 2.1, b: 1.9, unit: "" },
    ],
    extra: [
      ["Dragones asegurados", "3 vs 1"],
      ["Barón Nashor", "1 vs 0"],
      ["Duración Mapa 1", "31 min 14 s"],
    ],
  },
];

/* =========================================================================
   SEGMENTO 1: CONSULTA DE INFORMACIÓN DEPORTIVA
   ========================================================================= */
function infoPage() {
  const state = loadState("info", {
    slide: 0,
    focusedId: "ali-uni",
    category: "Todas",
    extraOpen: false,
    prefSport: "Fútbol",
    dismissedAi: false,
  });
  const save = () => persist("info", state);
  const featured = MATCHES.filter((m) => m.featured);
  const categories = ["Todas", "Fútbol", "Básquet", "Tenis", "eSports"];
  const matchById = (id) => MATCHES.find((m) => m.id === id) || MATCHES[0];

  function renderCarousel() {
    const match = featured[state.slide % featured.length];
    $("#carousel-counter").textContent = `${(state.slide % featured.length) + 1} / ${featured.length}`;
    $("#carousel-track").innerHTML = `
      <article class="carousel-card">
        <div class="line-between">
          <span class="badge-sport">${escaped(match.sport)} · ${escaped(match.league)}</span>
          <span class="badge-live">${escaped(match.status)}</span>
        </div>
        <div class="line-between">
          <h3 class="carousel-teams">${escaped(match.home)} vs ${escaped(match.away)}</h3>
          <span class="score-pill">${escaped(match.score)}</span>
        </div>
        <div class="carousel-preview">
          ${match.stats.slice(0, 3).map((s) => `
            <div>
              <span>${escaped(s.label)}</span>
              <strong>${s.a}${s.unit} · ${s.b}${s.unit}</strong>
            </div>`).join("")}
        </div>
        <div class="actions">
          <button class="button primary" type="button" data-focus-stats="${match.id}">
            ${icon("chart")} Desplegar estadísticas del partido
          </button>
          <span class="muted push">${escaped(match.venue)}</span>
        </div>
      </article>`;

    $("#carousel-dots").innerHTML = featured.map((item, idx) => `
      <button type="button" class="carousel-dot" data-slide="${idx}"
        aria-label="Ir a ${escaped(item.home)} vs ${escaped(item.away)}"
        aria-current="${idx === state.slide ? "true" : "false"}"></button>`).join("");
  }

  function renderStats(focusPanel = false) {
    const match = matchById(state.focusedId);
    $("#stats-badge").textContent = match.status;
    $("#stats-match-title").textContent = `${match.home} vs ${match.away}`;
    $("#stats-match-meta").textContent = `${match.sport} · ${match.league} · ${match.venue}`;
    $("#stats-score").textContent = match.score;

    $("#stats-bars").innerHTML = match.stats.map((s) => {
      const total = Math.max(s.a + s.b, 1);
      const pctA = Math.round((s.a / total) * 100);
      const pctB = Math.round((s.b / total) * 100);
      return `
        <div class="stat-row">
          <div class="stat-values">
            <strong>${s.a}${s.unit}</strong>
            <span class="muted">${escaped(s.label)}</span>
            <strong>${s.b}${s.unit}</strong>
          </div>
          <div class="stat-track" aria-hidden="true">
            <div class="stat-bar-left"><div class="stat-fill-a" style="width:${pctA}%"></div></div>
            <div class="stat-bar-right"><div class="stat-fill-b" style="width:${pctB}%"></div></div>
          </div>
        </div>`;
    }).join("");

    const extraBox = $("#stats-extra");
    const toggleBtn = $("#stats-toggle-extra");
    extraBox.hidden = !state.extraOpen;
    toggleBtn.setAttribute("aria-expanded", String(state.extraOpen));
    toggleBtn.textContent = state.extraOpen ? "Ocultar datos adicionales" : "Desplegar más datos";
    extraBox.innerHTML = detailRows(match.extra);

    if (focusPanel) {
      const panel = $("#stats-panel");
      panel.classList.remove("is-focused");
      void panel.offsetWidth;
      panel.classList.add("is-focused");
      panel.scrollIntoView({ behavior: "smooth", block: "nearest" });
      panel.focus({ preventScroll: true });
      $("#stats-status").textContent = `Estadísticas focalizadas: ${match.home} contra ${match.away}.`;
      setSection("estadisticas");
    }
  }

  function renderCategories() {
    $("#category-tabs").innerHTML = categories.map((cat) => {
      const count = cat === "Todas" ? MATCHES.length : MATCHES.filter((m) => m.sport === cat).length;
      return `<button type="button" class="chip" data-cat="${escaped(cat)}" aria-pressed="${state.category === cat}">${escaped(cat)} (${count})</button>`;
    }).join("");

    const list = state.category === "Todas" ? MATCHES : MATCHES.filter((m) => m.sport === state.category);
    $("#category-count").textContent = list.length === 1 ? "1 evento" : `${list.length} eventos`;
    $("#category-list").innerHTML = list.map((m) => `
      <article class="panel offer-card">
        <div>
          <span class="badge-sport">${escaped(m.sport)} · ${escaped(m.league)}</span>
          <h3>${escaped(m.home)} vs ${escaped(m.away)}</h3>
          <p class="muted offer-meta">${escaped(m.status)} · Marcador: ${escaped(m.score)}</p>
        </div>
        <button class="button ${m.id === state.focusedId ? "soft" : "secondary"}" type="button" data-focus-stats="${m.id}">
          ${m.id === state.focusedId ? "En foco" : "Ver estadísticas"}
        </button>
      </article>`).join("");
  }

  function renderInfoAi() {
    const candidate = MATCHES.find((m) => m.sport === state.prefSport && m.id !== state.focusedId)
      || MATCHES.find((m) => m.id !== state.focusedId)
      || MATCHES[0];
    const msg = $("#info-ai-message");
    const accept = $("#info-ai-accept");
    const dismiss = $("#info-ai-dismiss");
    if (state.dismissedAi) {
      msg.innerHTML = '<p class="muted">Sugerencia oculta. Puedes cambiar tu deporte preferido en Preferencias.</p>';
      accept.hidden = true;
      dismiss.textContent = "Mostrar sugerencia";
    } else {
      msg.innerHTML = `<p><strong>${escaped(candidate.home)} vs ${escaped(candidate.away)}</strong> (${escaped(candidate.sport)}) registra alta intensidad estadística en ${escaped(candidate.stats[0].label.toLowerCase())}.</p>`;
      accept.hidden = false;
      accept.dataset.target = candidate.id;
      dismiss.textContent = "Descartar";
    }
  }

  $("#carousel-prev").addEventListener("click", () => {
    state.slide = (state.slide - 1 + featured.length) % featured.length;
    save();
    renderCarousel();
    $("#carousel-status").textContent = `Mostrando ${featured[state.slide].home} vs ${featured[state.slide].away}.`;
  });

  $("#carousel-next").addEventListener("click", () => {
    state.slide = (state.slide + 1) % featured.length;
    save();
    renderCarousel();
    $("#carousel-status").textContent = `Mostrando ${featured[state.slide].home} vs ${featured[state.slide].away}.`;
  });

  delegate($("#carousel-dots"), "click", "[data-slide]", (btn) => {
    state.slide = Number(btn.dataset.slide);
    save();
    renderCarousel();
  });

  delegate(document.body, "click", "[data-focus-stats]", (btn) => {
    state.focusedId = btn.dataset.focusStats;
    state.extraOpen = true;
    save();
    renderStats(true);
    renderCategories();
    renderInfoAi();
  });

  $("#stats-toggle-extra").addEventListener("click", () => {
    state.extraOpen = !state.extraOpen;
    save();
    renderStats(false);
  });

  $("#stats-modal-btn").addEventListener("click", () => {
    const match = matchById(state.focusedId);
    showDialog(`Ficha completa · ${match.home} vs ${match.away}`, `
      ${detailRows([
        ["Deporte", match.sport],
        ["Competición", match.league],
        ["Estado", `${match.status} (${match.score})`],
        ["Sede", match.venue],
        ...match.extra,
      ])}`);
  });

  delegate($("#category-tabs"), "click", "[data-cat]", (btn) => {
    state.category = btn.dataset.cat;
    save();
    renderCategories();
    $(`[data-cat="${CSS.escape(state.category)}"]`, $("#category-tabs"))?.focus();
  });

  $("#info-ai-accept").addEventListener("click", (event) => {
    const id = event.currentTarget.dataset.target;
    if (!id) return;
    state.focusedId = id;
    state.extraOpen = true;
    save();
    renderStats(true);
    renderCategories();
    renderInfoAi();
  });

  $("#info-ai-dismiss").addEventListener("click", () => {
    state.dismissedAi = !state.dismissedAi;
    save();
    renderInfoAi();
  });

  $("#info-ai-prefs").addEventListener("click", () => {
    const body = showDialog("Preferencias del radar deportivo", `
      <form id="info-pref-form" class="dialog-form">
        <label>Deporte prioritario
          <select name="sport">
            ${["Fútbol", "Básquet", "Tenis", "eSports"].map((s) => `<option${s === state.prefSport ? " selected" : ""}>${s}</option>`).join("")}
          </select>
        </label>
        <button class="button primary" type="submit">Aplicar preferencias</button>
      </form>`);
    $("#info-pref-form", body).addEventListener("submit", (e) => {
      e.preventDefault();
      state.prefSport = e.target.elements.sport.value;
      state.dismissedAi = false;
      save();
      renderInfoAi();
      dialog.close();
    });
  });

  renderCarousel();
  renderStats(false);
  renderCategories();
  renderInfoAi();
}

/* =========================================================================
   SEGMENTO 2: COMPARADOR DE CUOTAS, GLOSARIO FLOTANTE Y CHATBOT
   ========================================================================= */
function oddsPage() {
  const initialMarkets = {
    "ali-uni": {
      "1x2": [
        { name: "BETPLAY Estándar (Local)", prev: 2.10, curr: 2.25 },
        { name: "Cuota Mejorada (Local)", prev: 2.30, curr: 2.42 },
        { name: "Mercado en Vivo (Local)", prev: 2.22, curr: 2.15 },
      ],
      over: [
        { name: "BETPLAY Estándar (+2.5)", prev: 1.85, curr: 1.92 },
        { name: "Cuota Mejorada (+2.5)", prev: 1.95, curr: 2.04 },
        { name: "Mercado en Vivo (+2.5)", prev: 1.88, curr: 1.80 },
      ],
      btts: [
        { name: "BETPLAY Estándar (Sí)", prev: 1.78, curr: 1.84 },
        { name: "Cuota Mejorada (Sí)", prev: 1.86, curr: 1.95 },
        { name: "Mercado en Vivo (Sí)", prev: 1.82, curr: 1.76 },
      ],
    },
    "rma-fcb": {
      "1x2": [
        { name: "BETPLAY Estándar (Local)", prev: 2.05, curr: 1.98 },
        { name: "Cuota Mejorada (Local)", prev: 2.18, curr: 2.26 },
        { name: "Mercado en Vivo (Local)", prev: 2.12, curr: 2.12 },
      ],
      over: [
        { name: "BETPLAY Estándar (+2.5)", prev: 1.62, curr: 1.68 },
        { name: "Cuota Mejorada (+2.5)", prev: 1.72, curr: 1.79 },
        { name: "Mercado en Vivo (+2.5)", prev: 1.66, curr: 1.64 },
      ],
      btts: [
        { name: "BETPLAY Estándar (Sí)", prev: 1.55, curr: 1.60 },
        { name: "Cuota Mejorada (Sí)", prev: 1.64, curr: 1.71 },
        { name: "Mercado en Vivo (Sí)", prev: 1.58, curr: 1.55 },
      ],
    },
    "lal-bos": {
      "1x2": [
        { name: "BETPLAY Estándar (Celtics)", prev: 1.75, curr: 1.82 },
        { name: "Cuota Mejorada (Celtics)", prev: 1.84, curr: 1.94 },
        { name: "Mercado en Vivo (Celtics)", prev: 1.80, curr: 1.72 },
      ],
      over: [
        { name: "BETPLAY Estándar (+220.5 pts)", prev: 1.90, curr: 1.96 },
        { name: "Cuota Mejorada (+220.5 pts)", prev: 1.98, curr: 2.05 },
        { name: "Mercado en Vivo (+220.5 pts)", prev: 1.92, curr: 1.88 },
      ],
      btts: [
        { name: "BETPLAY Estándar (Q4 +55 pts)", prev: 1.88, curr: 1.91 },
        { name: "Cuota Mejorada (Q4 +55 pts)", prev: 1.96, curr: 2.02 },
        { name: "Mercado en Vivo (Q4 +55 pts)", prev: 1.90, curr: 1.85 },
      ],
    },
  };

  const GLOSSARY = [
    { id: "cuota", cat: "Cuotas", term: "Cuota decimal", def: "Número que multiplica tu apuesta para calcular el retorno total. Ejemplo: S/ 50 a cuota 2.20 devuelve S/ 110." },
    { id: "prob", cat: "Cuotas", term: "Probabilidad implícita", def: "Porcentaje que representa una cuota (1 dividido entre la cuota). Una cuota 2.00 implica 50% de probabilidad." },
    { id: "value", cat: "Cuotas", term: "Value Bet (Apuesta de valor)", def: "Ocurre cuando la cuota ofrecida supera la probabilidad real que estimas según las estadísticas del evento." },
    { id: "1x2", cat: "Mercados", term: "Mercado 1X2", def: "Apuesta al resultado reglamentario: 1 (victoria local), X (empate) o 2 (victoria visitante)." },
    { id: "over", cat: "Mercados", term: "Over / Under (Más / Menos)", def: "Pronóstico sobre si el total de goles o puntos superará o quedará por debajo de una línea (ej. 2.5 goles)." },
    { id: "handicap", cat: "Mercados", term: "Hándicap asiático", def: "Ventaja o desventaja virtual asignada a un equipo para equilibrar cuotas y eliminar el empate en líneas medias." },
    { id: "cashout", cat: "Apuestas", term: "Cash Out (Cierre anticipado)", def: "Función que permite asegurar ganancias o reducir pérdidas cerrando una apuesta antes de que finalice el evento." },
    { id: "bankroll", cat: "Apuestas", term: "Bankroll (Gestión de saldo)", def: "Capital total destinado exclusivamente a apuestas, administrado en porcentajes controlados por boleto." },
  ];

  const state = loadState("odds", {
    matchId: "ali-uni",
    market: "1x2",
    criterion: "best",
    hiddenAi: false,
    tick: 0,
    oddsData: initialMarkets,
    history: [{ time: "Inicio", note: "Cuotas cargadas para comparación inicial." }],
    glossaryCat: "Todos",
    chat: [
      { from: "bot", text: "Hola, soy el asistente estadístico de BETPLAY. Pídeme comparar equipos, revisar rachas o analizar qué cuota ofrece mejor valor." },
    ],
  });
  const save = () => persist("odds", state);

  const matchSelect = $("#odds-match");
  const marketSelect = $("#odds-market");
  matchSelect.replaceChildren(
    ...Object.keys(state.oddsData).map((id) => {
      const m = MATCHES.find((item) => item.id === id);
      return new Option(`${m.home} vs ${m.away} (${m.sport})`, id, false, id === state.matchId);
    })
  );
  marketSelect.value = state.market;

  function currentRows() {
    return state.oddsData[state.matchId][state.market];
  }

  function renderComparison() {
    const rows = currentRows();
    const maxOdd = Math.max(...rows.map((r) => r.curr));
    $("#odds-table-body").innerHTML = rows.map((row) => {
      const diff = Number((row.curr - row.prev).toFixed(2));
      const cls = diff > 0 ? "up" : diff < 0 ? "down" : "flat";
      const symbol = diff > 0 ? "↑ +" : diff < 0 ? "↓ " : "= ";
      const label = diff > 0 ? "Subió" : diff < 0 ? "Bajó" : "Sin cambio";
      return `
        <tr>
          <th scope="row">${escaped(row.name)}</th>
          <td>${row.prev.toFixed(2)}</td>
          <td class="${row.curr === maxOdd ? "best" : ""}">${row.curr.toFixed(2)}${row.curr === maxOdd ? " ★" : ""}</td>
          <td><span class="delta ${cls}" aria-label="${label} ${Math.abs(diff).toFixed(2)}">${symbol}${diff.toFixed(2)}</span></td>
        </tr>`;
    }).join("");
    renderOddsAi(rows);
  }

  function renderOddsAi(rows) {
    const title = $("#odds-ai-title");
    const msg = $("#odds-ai-message");
    const why = $("#odds-ai-why");
    const hide = $("#odds-ai-hide");
    why.hidden = state.hiddenAi;
    hide.textContent = state.hiddenAi ? "Mostrar" : "Ocultar";

    if (state.hiddenAi) {
      title.textContent = "IA · Análisis oculto";
      msg.textContent = "Puedes seguir evaluando la tabla de variaciones libremente.";
      return;
    }

    const sorted = [...rows].sort((a, b) =>
      state.criterion === "trend" ? (b.curr - b.prev) - (a.curr - a.prev) : b.curr - a.curr
    );
    const best = sorted[0];
    const prob = ((1 / best.curr) * 100).toFixed(1);
    title.textContent = state.criterion === "trend" ? "IA · Mayor impulso al alza" : "IA · Mejor valor actual";
    msg.textContent = `${best.name} lidera con cuota ${best.curr.toFixed(2)} (probabilidad implícita ${prob}%).`;
  }

  matchSelect.addEventListener("change", () => {
    state.matchId = matchSelect.value;
    save();
    renderComparison();
  });

  marketSelect.addEventListener("change", () => {
    state.market = marketSelect.value;
    save();
    renderComparison();
  });

  $("#simulate-odds").addEventListener("click", () => {
    const deltas = [0.08, -0.05, 0.11, -0.07, 0.04, 0.0];
    const rows = currentRows();
    rows.forEach((row, idx) => {
      row.prev = row.curr;
      const step = deltas[(state.tick + idx) % deltas.length];
      row.curr = Number(Math.max(1.25, row.curr + step).toFixed(2));
    });
    state.tick += 1;
    const now = new Date().toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
    state.history.unshift({
      time: now,
      note: `${matchSelect.selectedOptions[0].text} · ${marketSelect.selectedOptions[0].text}: mejor cuota ${Math.max(...rows.map((r) => r.curr)).toFixed(2)}`,
    });
    state.history = state.history.slice(0, 6);
    save();
    $("#odds-updated").textContent = `Actualizado ${now}`;
    $("#odds-status").textContent = "Cuotas actualizadas con nuevas variaciones.";
    renderComparison();
  });

  $("#odds-history-btn").addEventListener("click", () => {
    showDialog("Historial de cambios de cuota", `
      <ul>${state.history.map((h) => `<li><strong>${escaped(h.time)}</strong> · ${escaped(h.note)}</li>`).join("")}</ul>`);
  });

  $("#odds-ai-hide").addEventListener("click", () => {
    state.hiddenAi = !state.hiddenAi;
    save();
    renderComparison();
  });

  $("#odds-ai-why").addEventListener("click", () => {
    const rows = currentRows();
    showDialog("Cómo se calcula el valor de cuota", `
      <p>La probabilidad implícita se obtiene dividiendo 1 entre la cuota decimal. A mayor cuota en el mismo mercado, mejor es el retorno potencial por cada sol apostado.</p>
      ${detailRows(rows.map((r) => [r.name, `Cuota ${r.curr.toFixed(2)} · Probabilidad ${(100 / r.curr).toFixed(1)}%`]))}`);
  });

  $("#odds-ai-criteria").addEventListener("click", () => {
    const body = showDialog("Criterio de análisis IA", `
      <form id="odds-crit-form" class="dialog-form">
        <label>Priorizar en la recomendación
          <select name="criterion">
            <option value="best"${state.criterion === "best" ? " selected" : ""}>Mayor cuota disponible</option>
            <option value="trend"${state.criterion === "trend" ? " selected" : ""}>Mayor variación positiva reciente</option>
          </select>
        </label>
        <button class="button primary" type="submit">Aplicar criterio</button>
      </form>`);
    $("#odds-crit-form", body).addEventListener("submit", (e) => {
      e.preventDefault();
      state.criterion = e.target.elements.criterion.value;
      state.hiddenAi = false;
      save();
      renderComparison();
      dialog.close();
    });
  });

  /* Chatbot estadístico */
  const chatLog = $("#chat-log");
  function renderChat() {
    chatLog.innerHTML = state.chat.map((msg) => `
      <div class="chat-msg ${msg.from}">
        <strong>${msg.from === "bot" ? "BETPLAY IA" : "Tú"}</strong>
        <span>${escaped(msg.text)}</span>
      </div>`).join("");
    chatLog.scrollTop = chatLog.scrollHeight;
  }

  function buildBotReply(query) {
    const q = normalized(query);
    if (q.includes("alianza") || q.includes("universitario")) {
      const m = MATCHES[0];
      return `${m.home} vs ${m.away} (${m.status}, ${m.score}): posesión ${m.stats[0].a}% vs ${m.stats[0].b}%, remates al arco ${m.stats[1].a} vs ${m.stats[1].b}, xG 1.82 frente a 1.24. Ventaja ofensiva actual para ${m.home}.`;
    }
    if (q.includes("madrid") || q.includes("barcelona") || q.includes("clasico")) {
      const m = MATCHES[1];
      return `${m.home} vs ${m.away}: promedio de ${m.stats[1].a} y ${m.stats[1].b} goles por partido respectivamente. Los últimos 5 clásicos promedian 3.2 goles totales, perfil favorable para mercados Más de 2.5.`;
    }
    if (q.includes("lakers") || q.includes("celtics") || q.includes("nba") || q.includes("basquet")) {
      const m = MATCHES[2];
      return `${m.home} vs ${m.away} (${m.score}): Celtics lidera en triples (${m.stats[1].b} vs ${m.stats[1].a}) y porcentaje de campo (${m.stats[0].b}% vs ${m.stats[0].a}%). Ritmo proyectado de 224 puntos.`;
    }
    if (q.includes("cuota") || q.includes("valor") || q.includes("mejor")) {
      const rows = currentRows();
      const top = [...rows].sort((a, b) => b.curr - a.curr)[0];
      return `En el mercado actual (${marketSelect.selectedOptions[0].text}), "${top.name}" ofrece la cuota más alta (${top.curr.toFixed(2)}), equivalente a ${(100 / top.curr).toFixed(1)}% de probabilidad implícita.`;
    }
    return "Puedo comparar estadísticas de Alianza vs Universitario, Real Madrid vs Barcelona, Lakers vs Celtics o analizar la mejor cuota activa en el comparador. Prueba uno de los chips sugeridos.";
  }

  function sendChat(text) {
    const clean = text.trim();
    if (!clean) return;
    state.chat.push({ from: "user", text: clean });
    state.chat.push({ from: "bot", text: buildBotReply(clean) });
    state.chat = state.chat.slice(-16);
    save();
    renderChat();
  }

  $("#chat-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const input = $("#chat-input");
    sendChat(input.value);
    input.value = "";
    input.focus();
  });

  delegate($("#chat-suggestions"), "click", "[data-prompt]", (btn) => {
    sendChat(btn.dataset.prompt);
  });

  $("#chat-clear").addEventListener("click", () => {
    state.chat = [{ from: "bot", text: "Chat reiniciado. ¿Qué partido o cuota deseas comparar ahora?" }];
    save();
    renderChat();
  });

  /* Glosario flotante */
  const fab = $("#glossary-fab");
  const navGlossaryBtn = $("#nav-glossary-btn");
  const drawer = $("#glossary-drawer");
  const glossarySearch = $("#glossary-search");

  function setDrawerOpen(open) {
    drawer.hidden = !open;
    fab.setAttribute("aria-expanded", String(open));
    navGlossaryBtn.setAttribute("aria-expanded", String(open));
    if (open) {
      renderGlossary();
      glossarySearch.focus();
    } else {
      fab.focus();
    }
  }

  function renderGlossary() {
    const cats = ["Todos", "Cuotas", "Mercados", "Apuestas"];
    $("#glossary-cats").innerHTML = cats.map((cat) =>
      `<button type="button" class="chip" data-gcat="${cat}" aria-pressed="${state.glossaryCat === cat}">${cat}</button>`
    ).join("");

    const q = normalized(glossarySearch.value);
    const items = GLOSSARY.filter((item) =>
      (state.glossaryCat === "Todos" || item.cat === state.glossaryCat) &&
      (!q || normalized(`${item.term} ${item.def}`).includes(q))
    );
    $("#glossary-status").textContent = items.length === 1 ? "1 término encontrado." : `${items.length} términos encontrados.`;
    $("#glossary-terms").innerHTML = items.length
      ? items.map((item, i) => `
          <details class="term"${i === 0 ? " open" : ""}>
            <summary>${escaped(item.term)}</summary>
            <p>${escaped(item.def)}</p>
          </details>`).join("")
      : '<p class="empty">No se encontraron términos con esa búsqueda.</p>';
  }

  fab.addEventListener("click", () => setDrawerOpen(drawer.hidden));
  navGlossaryBtn.addEventListener("click", () => setDrawerOpen(drawer.hidden));
  $("#glossary-close").addEventListener("click", () => setDrawerOpen(false));
  glossarySearch.addEventListener("input", renderGlossary);
  delegate($("#glossary-cats"), "click", "[data-gcat]", (btn) => {
    state.glossaryCat = btn.dataset.gcat;
    save();
    renderGlossary();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !drawer.hidden) setDrawerOpen(false);
  });

  renderComparison();
  renderChat();
}

/* =========================================================================
   SEGMENTO 3: SALDO SUPERIOR, CONFIRMACIÓN ANIMADA Y FAVORITOS
   ========================================================================= */
function frequentPage() {
  const today = dateKey(new Date());
  const events = MATCHES.map((m) => ({
    id: m.id,
    title: `${m.home} vs ${m.away}`,
    sport: m.sport,
    league: m.league,
    date: addDays(today, Math.max(1, m.daysAhead + 1)),
    markets: [
      { id: "home", label: `Gana ${m.home}`, odd: 2.15 },
      { id: "over", label: "Más de 2.5 goles / puntos altos", odd: 1.92 },
      { id: "away", label: `Gana ${m.away}`, odd: 2.85 },
    ],
  }));
  const eventById = (id) => events.find((e) => e.id === id) || events[0];

  const state = loadState("frequent", {
    balance: 1250,
    hideBalance: false,
    bankrollLimitPct: 10,
    favorites: ["ali-uni", "rma-fcb"],
    reminders: [
      { event: "ali-uni", date: addDays(today, 1) },
      { event: "rma-fcb", date: addDays(today, 2) },
    ],
    receipts: [
      { id: "BP-8491", event: "Alianza Lima vs Universitario", pick: "Más de 2.5 goles", stake: 50, odd: 1.92, payout: 96, time: "Hoy · 11:20" },
    ],
  });
  const save = () => persist("frequent", state);

  /* Saldo superior */
  function renderBalance() {
    $("#balance-value").textContent = state.hideBalance ? "S/ ••••••" : money(state.balance);
    const btn = $("#toggle-balance");
    press(btn, state.hideBalance);
    btn.setAttribute("aria-label", state.hideBalance ? "Mostrar saldo" : "Ocultar saldo");
  }

  $("#toggle-balance").addEventListener("click", () => {
    state.hideBalance = !state.hideBalance;
    save();
    renderBalance();
    $("#balance-status").textContent = state.hideBalance ? "Saldo oculto." : `Saldo visible: ${money(state.balance)}.`;
  });

  $("#topup-btn").addEventListener("click", () => {
    const body = showDialog("Recargar saldo disponible", `
      <form id="topup-form" class="dialog-form">
        <p class="muted">Simulación de recarga instantánea para pruebas del boleto rápido.</p>
        <label>Monto a recargar (S/)
          <input name="amount" type="number" min="10" max="5000" step="10" value="200" required>
        </label>
        <button class="button primary" type="submit">Confirmar recarga</button>
      </form>`);
    $("#topup-form", body).addEventListener("submit", (e) => {
      e.preventDefault();
      const amount = Number(e.target.elements.amount.value);
      if (!Number.isFinite(amount) || amount < 10) return;
      state.balance = Number((state.balance + amount).toFixed(2));
      save();
      renderBalance();
      updateBetSummary();
      $("#balance-status").textContent = `Recarga confirmada. Nuevo saldo: ${money(state.balance)}.`;
      dialog.close();
    });
  });

  /* Formulario de apuesta + animación de confirmación de pago + IA bankroll */
  const eventSelect = $("#bet-event");
  const marketSelect = $("#bet-market");
  const stakeInput = $("#bet-stake");
  const betError = $("#bet-error");
  const paymentStage = $("#payment-stage");

  eventSelect.replaceChildren(...events.map((e) => new Option(`${e.title} (${e.sport})`, e.id)));

  function fillMarkets() {
    const ev = eventById(eventSelect.value);
    marketSelect.replaceChildren(...ev.markets.map((m) => new Option(`${m.label} · ${m.odd.toFixed(2)}`, m.id)));
  }

  function selectedMarket() {
    const ev = eventById(eventSelect.value);
    return ev.markets.find((m) => m.id === marketSelect.value) || ev.markets[0];
  }

  function updateBetSummary() {
    const market = selectedMarket();
    const stake = Number(stakeInput.value) || 0;
    const payout = stake * market.odd;
    $("#bet-odd-display").textContent = `Cuota ${market.odd.toFixed(2)}`;
    $("#bet-payout-display").textContent = money(Math.max(0, payout));

    const pct = state.balance > 0 ? (stake / state.balance) * 100 : 100;
    const aiMsg = $("#bet-ai-message");
    const adjustBtn = $("#bet-ai-adjust");
    if (stake <= 0) {
      aiMsg.textContent = "Introduce un monto válido para evaluar el impacto en tu bankroll.";
      adjustBtn.hidden = true;
    } else if (pct > state.bankrollLimitPct) {
      aiMsg.innerHTML = `<strong>Alerta preventiva:</strong> esta apuesta usa el ${pct.toFixed(1)}% de tu saldo (límite configurado: ${state.bankrollLimitPct}%).`;
      adjustBtn.hidden = false;
    } else {
      aiMsg.textContent = `Gestión equilibrada: representa el ${pct.toFixed(1)}% de tu saldo disponible (dentro de tu límite del ${state.bankrollLimitPct}%).`;
      adjustBtn.hidden = true;
    }
  }

  eventSelect.addEventListener("change", () => {
    fillMarkets();
    updateBetSummary();
  });
  marketSelect.addEventListener("change", updateBetSummary);
  stakeInput.addEventListener("input", () => {
    betError.textContent = "";
    stakeInput.removeAttribute("aria-invalid");
    updateBetSummary();
  });

  delegate($("#quick-stakes"), "click", "[data-stake]", (btn) => {
    stakeInput.value = btn.dataset.stake;
    betError.textContent = "";
    stakeInput.removeAttribute("aria-invalid");
    updateBetSummary();
  });

  $("#bet-ai-adjust").addEventListener("click", () => {
    const safeStake = Math.max(5, Math.floor((state.balance * 0.05) / 5) * 5);
    stakeInput.value = String(safeStake);
    updateBetSummary();
    stakeInput.focus();
  });

  $("#bet-ai-why").addEventListener("click", () => {
    const stake = Number(stakeInput.value) || 0;
    const recommended = Math.max(5, Math.floor((state.balance * 0.05) / 5) * 5);
    showDialog("Cálculo de gestión de bankroll", `
      <p>Para proteger tu saldo en apuestas frecuentes, la guía estándar sugiere no arriesgar más del ${state.bankrollLimitPct}% en un solo boleto.</p>
      ${detailRows([
        ["Saldo actual", money(state.balance)],
        ["Apuesta ingresada", money(stake)],
        ["Porcentaje del saldo", `${state.balance ? ((stake / state.balance) * 100).toFixed(1) : "0.0"}%`],
        ["Sugerencia conservadora (5%)", money(recommended)],
      ])}`);
  });

  $("#bet-ai-limit").addEventListener("click", () => {
    const body = showDialog("Configurar límite de bankroll", `
      <form id="limit-form" class="dialog-form">
        <label>Porcentaje máximo sugerido por apuesta (%)
          <input name="limit" type="number" min="2" max="25" value="${state.bankrollLimitPct}" required>
        </label>
        <button class="button primary" type="submit">Guardar límite</button>
      </form>`);
    $("#limit-form", body).addEventListener("submit", (e) => {
      e.preventDefault();
      state.bankrollLimitPct = Math.min(25, Math.max(2, Number(e.target.elements.limit.value)));
      save();
      updateBetSummary();
      dialog.close();
    });
  });

  $("#bet-form").addEventListener("submit", (e) => {
    e.preventDefault();
    betError.textContent = "";
    const stake = Number(stakeInput.value);
    if (!Number.isFinite(stake) || stake < 5) {
      betError.textContent = "Ingresa un monto mínimo de S/ 5.00.";
      stakeInput.setAttribute("aria-invalid", "true");
      stakeInput.focus();
      return;
    }
    if (stake > state.balance) {
      betError.textContent = "Saldo insuficiente. Reduce el monto o usa el botón + Recargar en la cabecera.";
      stakeInput.setAttribute("aria-invalid", "true");
      stakeInput.focus();
      return;
    }

    const ev = eventById(eventSelect.value);
    const market = selectedMarket();
    const payout = Number((stake * market.odd).toFixed(2));
    const receiptId = `BP-${Math.floor(1000 + Math.random() * 9000)}`;
    const now = new Date().toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit" });

    state.balance = Number((state.balance - stake).toFixed(2));
    state.receipts.unshift({
      id: receiptId,
      event: ev.title,
      pick: market.label,
      stake,
      odd: market.odd,
      payout,
      time: `Hoy · ${now}`,
    });
    state.receipts = state.receipts.slice(0, 8);
    save();
    renderBalance();
    updateBetSummary();
    renderReceipts();

    paymentStage.hidden = false;
    paymentStage.innerHTML = `
      <div class="pay-anim" aria-hidden="true">
        <svg viewBox="0 0 64 64" fill="none">
          <circle class="pay-ring" cx="32" cy="32" r="26" stroke-width="4"/>
          <path class="pay-check" d="M20 33l8 8 16-17" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
      </div>
      <span class="pay-badge">Pago confirmado · ${receiptId}</span>
      <h3>${escaped(ev.title)}</h3>
      <p class="muted">${escaped(market.label)} · Pagado: <strong>${money(stake)}</strong> · Retorno potencial: <strong>${money(payout)}</strong></p>
      <button class="button secondary" type="button" id="close-payment-stage">Realizar otra apuesta</button>`;
    paymentStage.scrollIntoView({ behavior: "smooth", block: "nearest" });
    $("#close-payment-stage", paymentStage).addEventListener("click", () => {
      paymentStage.hidden = true;
      stakeInput.focus();
    });
  });

  function renderReceipts() {
    $("#receipt-count").textContent = `${state.receipts.length} registrados`;
    $("#receipt-list").innerHTML = state.receipts.map((r) => `
      <article class="panel offer-card">
        <div>
          <h3>${escaped(r.event)}</h3>
          <p class="muted offer-meta">${escaped(r.id)} · ${escaped(r.pick)} · ${escaped(r.time)}</p>
        </div>
        <span class="metric">${money(r.stake)} → ${money(r.payout)}</span>
      </article>`).join("");
  }

  /* Recordatorios de eventos favoritos (Lista + Calendario) */
  const favList = $("#fav-list");
  const favStatus = $("#fav-status");
  const favForm = $("#fav-form");
  const favSelect = $("#fav-event-select");
  const favDate = $("#fav-date");
  const favCalendar = $("#fav-calendar");
  let editingEvent = null;
  let calMode = false;
  let calSelection = "";
  const firstDate = localDate(state.reminders[0]?.date || today);
  let monthCursor = new Date(firstDate.getFullYear(), firstDate.getMonth(), 1);

  function renderReminders() {
    const sorted = [...state.reminders].sort((a, b) => a.date.localeCompare(b.date));
    const visible = calMode && calSelection ? sorted.filter((r) => r.date === calSelection) : sorted;
    $("#fav-summary").textContent = sorted.length ? `${sorted.length} activos` : "Sin alertas";

    favList.innerHTML = visible.length ? visible.map(({ event, date }) => {
      const ev = eventById(event);
      const isFav = state.favorites.includes(event);
      return `
        <article class="reminder-item">
          <div class="line-between">
            <div>
              <h3>${escaped(ev.title)}</h3>
              <p class="muted offer-meta">${escaped(ev.sport)} · Inicio: ${shortDate(ev.date)} · Avisar: ${shortDate(date)}</p>
            </div>
            <button type="button" class="star-btn" data-star="${event}" aria-pressed="${isFav}" aria-label="${isFav ? "Quitar de favoritos" : "Marcar favorito"} ${escaped(ev.title)}">
              ${icon("star")}
            </button>
          </div>
          <div class="actions">
            <button class="button secondary" type="button" data-edit-rem="${event}">Editar</button>
            <button class="button secondary" type="button" data-del-rem="${event}">Eliminar</button>
          </div>
        </article>`;
    }).join("") : `<p class="empty">${calSelection && calMode ? "No hay eventos favoritos recordados en esa fecha." : "Agrega un recordatorio para tus próximos partidos favoritos."}</p>`;
  }

  function renderCalendar() {
    const year = monthCursor.getFullYear();
    const month = monthCursor.getMonth();
    const startOffset = (monthCursor.getDay() + 6) % 7;
    const days = new Date(year, month + 1, 0).getDate();
    const title = new Intl.DateTimeFormat("es-PE", { month: "long", year: "numeric" }).format(monthCursor);
    const weekdays = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"].map((d) => `<span aria-hidden="true">${d}</span>`).join("");

    favCalendar.innerHTML = `
      <div class="calendar">
        <div class="line-between">
          <button type="button" class="icon-button" data-month="-1" aria-label="Mes anterior">${icon("left")}</button>
          <h3>${title}</h3>
          <button type="button" class="icon-button" data-month="1" aria-label="Mes siguiente">${icon("right")}</button>
        </div>
        <div class="calendar-grid" role="group" aria-label="Días de ${title}">
          ${weekdays}${'<span aria-hidden="true"></span>'.repeat(startOffset)}
          ${Array.from({ length: days }, (_, i) => {
            const d = dateKey(new Date(year, month, i + 1));
            const has = state.reminders.some((r) => r.date === d);
            return `<button type="button" data-day="${d}" class="${has ? "has-entry" : ""}" aria-pressed="${d === calSelection}" aria-label="${shortDate(d)}${has ? ", con recordatorio" : ""}">${i + 1}</button>`;
          }).join("")}
        </div>
      </div>`;
  }

  function validateFavForm() {
    const ev = eventById(favSelect.value);
    const d = favDate.value;
    $("#fav-event-kickoff").textContent = `Fecha del evento: ${shortDate(ev.date)}.`;
    let error = "";
    if (d && d > ev.date) error = "El recordatorio debe ser anterior o igual al día del evento.";
    else if (d && d < today) error = "Elige una fecha a partir de hoy.";
    else if (state.reminders.some((r) => r.event === ev.id && r.event !== editingEvent)) error = "Este evento ya tiene un recordatorio activo.";
    $("#fav-error").textContent = error;
    $("#save-fav-reminder").disabled = !d || Boolean(error);
    return Boolean(d) && !error;
  }

  function openFavForm(eventId = null, isEdit = false) {
    editingEvent = isEdit ? eventId : null;
    const available = events.find((e) => !state.reminders.some((r) => r.event === e.id)) || events[0];
    favSelect.replaceChildren(...events.map((e) => new Option(e.title, e.id, false, e.id === (eventId || available.id))));
    favSelect.disabled = isEdit;
    const existing = state.reminders.find((r) => r.event === eventId);
    favDate.value = existing ? existing.date : today;
    favDate.min = today;
    favForm.hidden = false;
    validateFavForm();
    (isEdit ? favDate : favSelect).focus();
  }

  $("#fav-list-view").addEventListener("click", () => {
    calMode = false;
    calSelection = "";
    favCalendar.hidden = true;
    press($("#fav-list-view"), true);
    press($("#fav-cal-view"), false);
    renderReminders();
  });

  $("#fav-cal-view").addEventListener("click", () => {
    calMode = true;
    calSelection = "";
    favCalendar.hidden = false;
    press($("#fav-list-view"), false);
    press($("#fav-cal-view"), true);
    renderCalendar();
    renderReminders();
  });

  delegate(favCalendar, "click", "[data-month]", (btn) => {
    monthCursor.setMonth(monthCursor.getMonth() + Number(btn.dataset.month));
    calSelection = "";
    renderCalendar();
    renderReminders();
  });

  delegate(favCalendar, "click", "[data-day]", (btn) => {
    calSelection = calSelection === btn.dataset.day ? "" : btn.dataset.day;
    for (const b of $$("[data-day]", favCalendar)) press(b, b.dataset.day === calSelection);
    renderReminders();
  });

  $("#new-fav-reminder").addEventListener("click", () => openFavForm());
  $("#cancel-fav-reminder").addEventListener("click", () => {
    favForm.hidden = true;
    favStatus.textContent = "Edición cancelada.";
  });
  favSelect.addEventListener("change", validateFavForm);
  favDate.addEventListener("input", validateFavForm);

  favForm.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!validateFavForm()) return;
    const ev = favSelect.value;
    const d = favDate.value;
    state.reminders = state.reminders.filter((r) => r.event !== ev);
    state.reminders.push({ event: ev, date: d });
    if (!state.favorites.includes(ev)) state.favorites.push(ev);
    save();
    favForm.hidden = true;
    favStatus.textContent = `Recordatorio guardado para el ${shortDate(d)}.`;
    if (calMode) renderCalendar();
    renderReminders();
  });

  delegate(favList, "click", "[data-star]", (btn) => {
    const id = btn.dataset.star;
    if (state.favorites.includes(id)) state.favorites = state.favorites.filter((x) => x !== id);
    else state.favorites.push(id);
    save();
    renderReminders();
  });

  delegate(favList, "click", "[data-edit-rem]", (btn) => openFavForm(btn.dataset.editRem, true));

  delegate(favList, "click", "[data-del-rem]", (btn) => {
    const id = btn.dataset.delRem;
    const ev = eventById(id);
    const body = showDialog("Eliminar recordatorio", `
      <p>¿Deseas eliminar el recordatorio de ${escaped(ev.title)}?</p>
      <div class="actions">
        <button class="button secondary" type="button" id="cancel-del">Cancelar</button>
        <button class="button primary" type="button" id="confirm-del">Eliminar</button>
      </div>`);
    $("#cancel-del", body).addEventListener("click", () => dialog.close());
    $("#confirm-del", body).addEventListener("click", () => {
      state.reminders = state.reminders.filter((r) => r.event !== id);
      save();
      dialog.close();
      favStatus.textContent = "Recordatorio eliminado.";
      if (calMode) renderCalendar();
      renderReminders();
    });
  });

  renderBalance();
  fillMarkets();
  updateBetSummary();
  renderReceipts();
  renderReminders();
}

const pages = { info: infoPage, odds: oddsPage, frequent: frequentPage };
pages[document.body.dataset.page]?.();
