/*
 * Bevölkerungsentwicklung
 * Quelle: Statistisches Amt München via opendata.muenchen.de
 * Lizenz: Datenlizenz Deutschland Namensnennung 2.0 (dl-by-de/2.0)
 *
 * Spalten: MONATSZAHL, AUSPRAEGUNG, JAHR, MONAT, WERT,
 *          VORJAHRESWERT, VERAEND_VORMONAT_PROZENT,
 *          VERAEND_VORJAHRESMONAT_PROZENT, ZWOELF_MONATE_MITTELWERT
 *
 * @param {Object}      configdata              – Konfigurationsdaten der App
 * @param {HTMLElement} enclosingHtmlDivElement – Ziel-Container
 * @returns {null}
 */

let beInstanzZaehler = 0;

// Iterierbare Cleanup-Registry (F-57): je gemountetem Container ein Teardown.
// app/app-base.js ruft onPageLeave() zu Beginn von loadPage() auf; die Registry
// bleibt bewusst eine echte Map, damit onPageLeave sie durchlaufen und jeden
// Eintrag löschen kann. odasChart/disposed bleiben lokal je app()-Aufruf; die
// Cleanup-Closure schließt genau über die jeweilige Instanz.
var beCleanups = new Map();

function onPageLeave(page) {
  beCleanups.forEach(function (cleanup, container) {
    try {
      cleanup();
    } catch (error) {
      console.warn("Fehler beim Abräumen der Bevölkerungsentwicklung-Instanz:", error);
    }
    beCleanups.delete(container);
  });
}

// ── Hilfsfunktion: HTML-Escaping für Textfelder ─────────────────────────────
function escapeHtml(str) {
  if (str === null || str === undefined) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// ── Hilfsfunktion: Methodikbox (TODO 2) ─────────────────────────────────
function renderMethodikbox(configdata, uid) {
  const hinweis = String(configdata.datenquelleHinweis || "").trim();
  const stand = String(configdata.datenStand || "").trim();
  if (!hinweis && !stand) return "";
  const standHtml = stand
    ? '<p class="text-muted small mb-2">' + escapeHtml(stand) + "</p>"
    : "";
  return (
    '<section class="be-methodik mt-3">' +
    '<button class="be-methodik-toggle collapsed" type="button" ' +
    'data-bs-toggle="collapse" data-bs-target="#be-methodik-body-' + uid + '" ' +
    'aria-expanded="false" aria-controls="be-methodik-body-' + uid + '">' +
    '<h2 class="h5 mb-0">Methodik &amp; Datenquelle</h2>' +
    '<span class="be-methodik-chevron" aria-hidden="true">&#9662;</span>' +
    "</button>" +
    '<div id="be-methodik-body-' + uid + '" class="collapse">' +
    '<div class="be-methodik-content">' +
    standHtml +
    hinweis +
    "</div></div></section>"
  );
}

// ── Hilfsfunktion: Weitere Informationen (TODO 4) ────────────────────────
function renderWeitereInfos(configdata) {
  const links = String(configdata.weiterfuehrendeLinks || "").trim();
  if (!links) return "";
  return (
    '<section class="be-weitere-infos mt-4">' +
    '<h2 class="h5 mb-3">Weitere Informationen</h2>' +
    '<div class="be-weitere-infos-content">' +
    links +
    "</div></section>"
  );
}

function isOdasProxyEnabled(configdata = {}) {
  return String(configdata.proxyAktiv || "").trim().toLowerCase() === "ja";
}

function extractPathFromUrl(url) {
  try {
    const parsedUrl = new URL(url);
    return parsedUrl.pathname + parsedUrl.search;
  } catch (_error) {
    return String(url || "");
  }
}

function getOdasAppBasePath(pathname) {
  let appPath =
    pathname === undefined
      ? typeof window !== "undefined"
        ? window.location.pathname
        : "/"
      : String(pathname || "/");

  if (!appPath.endsWith("/")) {
    const lastSlashIndex = appPath.lastIndexOf("/");
    const lastSegment = appPath.substring(lastSlashIndex + 1);
    if (lastSegment.includes(".")) {
      appPath = appPath.substring(0, lastSlashIndex + 1);
    }
  }

  return appPath.replace(/\/+$/, "");
}

function getOdasProxyEndpoint(targetUrl, pathname) {
  const appPath = getOdasAppBasePath(pathname);
  return `${appPath}/odp-data?path=${encodeURIComponent(targetUrl)}`;
}

async function fetchViaOdasProxy(targetUrl, options = {}) {
  if (typeof isKeineDatenquelleKonfiguriert === "function" && isKeineDatenquelleKonfiguriert(targetUrl)) {
    throw new Error("Keine Datenquelle konfiguriert.");
  } else if (typeof isKeineDatenquelleKonfiguriert !== "function") {
    const v = String(targetUrl || "").trim();
    if (!v || /^\{\{.*\}\}$/.test(v) || /^<.*>$/.test(v)) throw new Error("Keine Datenquelle konfiguriert.");
  }

  const response = await fetch(getOdasProxyEndpoint(targetUrl), {
    method: "POST",
    signal: options && options.signal ? options.signal : undefined,
  });

  if (!response.ok) {
    let body = "";
    try {
      body = await response.text();
    } catch (_e) {}
    const originHint = /origin not allowed/i.test(body) ? " – URL origin not allowed" : "";
    throw new Error(`ODAS-Proxy-Fehler: HTTP ${response.status}${originHint}`);
  }

  const proxyData = await response.json();
  if (!proxyData || typeof proxyData.content !== "string") {
    throw new Error("ODAS-Proxy-Antwort enthält keinen content-String.");
  }

  return proxyData.content;
}

async function fetchOdasResource(targetUrl, configdata = {}, options = {}) {
  if (isOdasProxyEnabled(configdata)) {
    return fetchViaOdasProxy(targetUrl, options);
  }

  try {
    const response = await fetch(targetUrl, { signal: options.signal });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    return response.text();
  } catch (error) {
    // Abbruch ist kein Fehlerfall (BE-B5).
    if (error && error.name === "AbortError") throw error;
    throw new Error(
      `Direkter Datenabruf fehlgeschlagen (${error.message}). Bitte prüfen Sie die Daten-URL und die CORS-Freigabe der Datenquelle.`,
    );
  }
}

/**
 * Löst eine benannte Datenressource aus configdata.apiurls auf.
 * Neue apiurls-Form (typ: "array"); das frühere skalare apiurl wird nicht mehr gelesen.
 * @returns {string} getrimmte URL, oder "" für den Zustand "keine Quelle konfiguriert"
 */
function getOdasApiUrl(configdata, name) {
  const liste = Array.isArray(configdata && configdata.apiurls) ? configdata.apiurls : [];
  const treffer = liste.find((eintrag) => eintrag && eintrag.name === name);
  return String((treffer && treffer.url) || "").trim();
}

async function fetchOdasJson(targetUrl, configdata = {}) {
  const rawContent = await fetchOdasResource(targetUrl, configdata);
  try {
    return JSON.parse(rawContent);
  } catch (_error) {
    throw new Error(
      `Die konfigurierte Daten-URL liefert kein JSON, sondern ${describeNonJsonPayload(rawContent)}. ` +
        "Bitte in der Instanzkonfiguration den API-Endpunkt der Datenquelle eintragen, " +
        "nicht den Datensatz- oder Download-Link.",
    );
  }
}

function describeNonJsonPayload(rawContent) {
  const text = String(rawContent == null ? "" : rawContent).trim();
  if (!text) return "eine leere Antwort";
  if (text.startsWith("<")) return "eine HTML-Seite";
  const firstLine = text.split(/\r?\n/, 1)[0];
  if (/[,;]/.test(firstLine)) return "eine CSV- oder Textdatei";
  return "unlesbaren Inhalt";
}

function isKeineDatenquelleKonfiguriert(targetUrl) {
  const quelle = String(targetUrl || "").trim();
  return !quelle || /^\{\{.*\}\}$/.test(quelle) || /^<.*>$/.test(quelle);
}


const TYP_BEZEICHNUNG = {
  "ckan-dkan-ds": "Tabellen-API mit Daten-ID",
  "ckan-ps": "Datensatz-API",
  "ckan-dl": "Datei-Download",
  "ods21": "Open-Data-Suche (API v2.1)",
  "wfs": "Kartendienst (WFS)",
  "sparql": "Wissensdatenbank (SPARQL)",
  "csv-zip": "Statische Datei"
};

function validateUrlTypErwartung(url, erwarteterTyp) {
  const u = String(url || "");
  if (!erwarteterTyp || isKeineDatenquelleKonfiguriert(u)) return null;
  const checks = {
    "ckan-dkan-ds": /\/api\/3\/action\/datastore_search\?resource_id=/i,
    "ckan-ps": /\/api\/3\/action\/package_show\?id=/i,
    "ckan-dl": /\/dataset\/.*\/resource\/.*\/download\//i,
    "ods21": /\/api\/explore\/v2\.1\//i,
    "wfs": /service=WFS/i,
    "sparql": /\/api\/ts\/v1\/kg\/sparql/i,
    "csv-zip": /\.(csv|json|zip)(\?|$)/i
  };
  const re = checks[erwarteterTyp];
  if (!re) return null;
  if (!re.test(u)) {
    const soll = TYP_BEZEICHNUNG[erwarteterTyp] || erwarteterTyp;
    return `Typ passt nicht: erwartet „${soll}", erhalten „${u.slice(0, 60)}…". Prüfen Sie den Hilfe-Tooltip bei „URLs zu Datenressourcen".`;
  }
  return null;
}

function classifyOdasFehler(error, kontext = {}) {
  const msg = String((error && error.message) || error || "");
  const url = String(kontext.url || "");
  const label = String(kontext.label || "Datenressource");
  const typLabel = String(kontext.typLabel || TYP_BEZEICHNUNG[kontext.erwarteterTyp] || "Datenquelle");
  if (/Keine Datenquelle konfiguriert/i.test(msg) || isKeineDatenquelleKonfiguriert(url)) {
    return {
      kind: "KEINE_QUELLE",
      titel: "Es ist keine Datenquelle konfiguriert.",
      hinweis: `Prüfen Sie unter „URLs zu Datenressourcen → ${label}", ob eine gültige ${typLabel}-URL eingetragen ist (Hilfe-Tooltip beachten).`,
      detail: msg,
      alertClass: "alert-info"
    };
  }
  if (/Typ passt nicht: erwartet/i.test(msg)) {
    return {
      kind: "TYP_MISMATCH",
      titel: msg,
      hinweis: `Diese App erwartet ${typLabel}. Korrigieren Sie die URL gemäß Hilfe-Tooltip (Beispiel dort).`,
      detail: msg,
      alertClass: "alert-danger"
    };
  }
  if (/URL origin not allowed/i.test(msg)) {
    return {
      kind: "PROXY_ORIGIN",
      titel: "ODAS-Proxy blockiert: Ziel-Origin nicht freigegeben.",
      hinweis: "Tragen Sie die Ziel-Origin als eigenen Eintrag unter „URLs zu Datenressourcen“ ein oder prüfen Sie proxyAktiv.",
      detail: msg,
      alertClass: "alert-danger"
    };
  }
  if (/ODAS-Proxy-Fehler/i.test(msg) || /kein content-String/i.test(msg)) {
    return {
      kind: "PROXY_HTTP",
      titel: msg,
      hinweis: "Prüfen Sie proxyAktiv und Erreichbarkeit im ODAS-Live-System (lokal 404 ist normal).",
      detail: msg,
      alertClass: "alert-danger"
    };
  }
  // Nur der Proxy-Helfer (Apps mit proxyAktiv) meldet "Direkter Datenabruf fehlgeschlagen".
  if (/Direkter Datenabruf fehlgeschlagen/i.test(msg)) {
    const corsHint = /Failed to fetch/i.test(msg) ? " – vermutlich CORS blockiert → im ODAS-Live proxyAktiv=ja." : "";
    return {
      kind: "DIREKT_CORS_HTTP",
      titel: msg,
      hinweis: `Prüfen Sie URL und CORS der Quelle${corsHint}`,
      detail: msg,
      alertClass: "alert-danger"
    };
  }
  if (/Failed to fetch/i.test(msg)) {
    return {
      kind: "NETZWERK",
      titel: msg,
      hinweis: "Die Quelle war nicht erreichbar. Prüfen Sie Internetverbindung und Erreichbarkeit der Quelle.",
      detail: msg,
      alertClass: "alert-danger"
    };
  }
  if (/liefert kein JSON/i.test(msg) || /HTML-Seite|CSV-|leere Antwort|unlesbaren/i.test(msg)) {
    return {
      kind: "PAYLOAD_TYP",
      titel: msg,
      hinweis: "Tragen Sie den passenden Endpunkt ein – nicht die Datensatzseite (/dataset/…) – Hilfe-Tooltip beachten.",
      detail: msg,
      alertClass: "alert-danger"
    };
  }
  if (/CKAN.*Fehler|success:false/i.test(msg)) {
    return {
      kind: "CKAN_API",
      titel: msg,
      hinweis: "Prüfen Sie Daten-ID / Datensatz-ID (existiert die Tabelle/Datei noch auf dem Portal?).",
      detail: msg,
      alertClass: "alert-danger"
    };
  }
  if (/\b404\b/.test(msg)) {
    return {
      kind: "HTTP_404",
      titel: msg,
      hinweis: "Die angefragte Adresse wurde nicht gefunden (404). Prüfen Sie, ob URL und Datensatz noch existieren. Lokal ohne ODAS gibt es weder Proxy noch Relay – Abrufe darüber enden dort mit 404.",
      detail: msg,
      alertClass: "alert-danger"
    };
  }
  return {
    kind: "UNBEKANNT",
    titel: msg || "Unbekannter Fehler beim Laden.",
    hinweis: "Prüfen Sie Konfiguration und Erreichbarkeit der Quelle.",
    detail: msg,
    alertClass: "alert-danger"
  };
}

function renderOdasFehler(container, error, kontext = {}) {
  if (!container) return;
  const typWarn = validateUrlTypErwartung(kontext.url, kontext.erwarteterTyp);
  if (typWarn && !/Typ passt nicht/i.test(String(error && error.message))) {
    error = new Error(typWarn);
  }
  const info = classifyOdasFehler(error, kontext);
  const url = String(kontext.url || "");
  const urlZeile = url ? `<p class="mb-1 small text-muted">Konfigurierte URL: <code>${escapeHtml(url.length > 80 ? url.slice(0, 80) + "…" : url)}</code></p>` : "";
  const titel = kontext.leer ? "Keine Datensätze gefunden." : info.titel;
  const alertClass = kontext.leer ? "alert-info" : info.alertClass;
  container.innerHTML = `<div class="alert ${alertClass}" role="alert"><strong>${escapeHtml(titel)}</strong><p class="mb-1">${escapeHtml(info.hinweis)}</p>${urlZeile}<details class="small"><summary>Details</summary><code>${escapeHtml(info.detail || String(error))}</code></details></div>`;
}


// PapaParse (CSV-Parsing) dynamisch aus app/vendor laden; Promise-basiert.
function ensurePapaparse() {
  return new Promise((resolve, reject) => {
    if (window.Papa) {
      resolve();
      return;
    }
    const vorhanden = document.getElementById("papaparse-script");
    if (vorhanden) {
      vorhanden.addEventListener("load", () => resolve());
      vorhanden.addEventListener("error", () =>
        reject(new Error("PapaParse konnte nicht geladen werden.")),
      );
      return;
    }
    const script = document.createElement("script");
    script.id = "papaparse-script";
    script.src = "vendor/papaparse/papaparse.min.js";
    script.onload = () => resolve();
    script.onerror = () =>
      reject(new Error("PapaParse konnte nicht geladen werden."));
    document.head.appendChild(script);
  });
}

// BE-B4: Deutsche Zahlformate korrekt lesen. Vorher machte
// parseFloat(..replace(",", ".")) aus „1.234,5" still 1.234.
function parseWert(value) {
  if (typeof value === "number") return value;
  let s = String(value == null ? "" : value).trim();
  if (!s) return NaN;
  s = s.replace(/\s/g, "");
  if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) {
    return parseFloat(s.replace(/\./g, "").replace(",", "."));
  }
  if (/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) {
    return parseFloat(s.replace(/,/g, ""));
  }
  if (/^-?\d+,\d+$/.test(s)) return parseFloat(s.replace(",", "."));
  return parseFloat(s);
}

// Live-Befund 27.10.2026: Nach einem Themenwechsel blieb eine themenfremde
// Ausprägung aktiv (0 Datensätze). Leeres Thema = alle Ausprägungen.
function auspraegungenZuThema(records, thema) {
  return [...new Set(records
    .filter((r) => !thema || String(r["MONATSZAHL"]) === thema)
    .map((r) => r["AUSPRAEGUNG"]))];
}

// Letzter Monat (JJJJMM) mit veröffentlichtem Zahlenwert; "NA" und "Summe" zählen nicht.
function letzterVeroeffentlichterMonat(records) {
  return records.reduce((max, r) => {
    const monat = String(r["MONAT"] || "");
    if (!/^\d{6}$/.test(monat) || !Number.isFinite(parseWert(r["WERT"]))) return max;
    return monat > max ? monat : max;
  }, "");
}

function formatMonat(jjjjmm) {
  const namen = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli",
    "August", "September", "Oktober", "November", "Dezember"];
  const m = /^(\d{4})(\d{2})$/.exec(String(jjjjmm || ""));
  const name = m && namen[Number(m[2]) - 1];
  return name ? `${name} ${m[1]}` : "";
}

// Jahrestabellen (z. B. opendata.readi.de: Spalte „Jahr“ + eine Spalte je
// Kennzahl) in die Münchner Langform umwandeln: jede Kennzahl wird ein Thema.
// Daten mit Feld WERT, ohne Jahr-Spalte oder mit mehrfach vorkommenden Jahren
// (Langtabelle, z. B. je Stadtteil) bleiben unverändert (gleiches Objekt).
function breiteTabelleZuLang(result) {
  const ids = (result.fields || []).map((f) => f.id);
  const jahrFeld = ids.find((id) => /^jahr$/i.test(id));
  if (ids.includes("WERT") || !jahrFeld) return result;
  const jahre = (result.records || []).map((r) => String(r[jahrFeld] ?? "").trim());
  if (new Set(jahre).size !== jahre.length) return result;
  const kennzahlen = ids.filter((id) => id !== "_id" && id !== "_full_text" && id !== jahrFeld);
  const records = [];
  (result.records || []).forEach((r) => {
    const jahr = String(r[jahrFeld] ?? "").trim();
    kennzahlen.forEach((k) => records.push({
      MONATSZAHL: k,
      AUSPRAEGUNG: "insgesamt",
      JAHR: jahr,
      MONAT: /^\d{4}$/.test(jahr) ? jahr + "12" : "",
      WERT: r[k],
    }));
  });
  const fields = ["MONATSZAHL", "AUSPRAEGUNG", "JAHR", "MONAT", "WERT"].map((id) => ({ id }));
  return { ...result, records, fields, jahresTabelle: true };
}

function safeHttpUrl(value) {
  const s = String(value || "").trim();
  return /^https?:\/\//i.test(s) ? s : "";
}

// Quellenzeile unter dem Titel: München wie bisher, andere Quellen mit Link
// auf urlDaten (nur http/https) bzw. die Herkunft der API-URL.
function quellenzeileHtml(configdata, apiurl) {
  let api = null;
  try { api = new URL(apiurl); } catch (e) { api = null; }
  if (api && api.hostname === "opendata.muenchen.de") {
    return `Quelle: Statistisches Amt München &mdash;
        <a href="https://opendata.muenchen.de/dataset/monatszahlen-bevoelkerung"
           target="_blank" rel="noopener">opendata.muenchen.de</a> &mdash;
        Lizenz: <a href="https://www.govdata.de/dl-de/by-2-0"
           target="_blank" rel="noopener">dl-by-de/2.0</a>`;
  }
  const link = safeHttpUrl(configdata && configdata.urlDaten) || safeHttpUrl(api ? api.origin : "");
  if (!link) return "";
  const host = api ? api.hostname : link;
  return `Quelle: <a href="${escapeHtml(link)}" target="_blank" rel="noopener">${escapeHtml(host)}</a>`;
}

// ── Hilfsfunktion: Ist ein String JSON? ───────────────────────────────────
function looksLikeJson(text) {
  const t = String(text).trim();
  return t.startsWith("{") || t.startsWith("[");
}

// ── CSV-Parser (Fallback falls Proxy CSV liefert) ──────────────────────────
function toCkanShape(records, headerNames = []) {
  const fieldSet = new Set();
  headerNames.forEach((h) => {
    if (String(h).trim()) fieldSet.add(String(h).trim());
  });
  records.forEach((row) => {
    if (row && typeof row === "object")
      Object.keys(row).forEach((k) => fieldSet.add(k));
  });
  return {
    success: true,
    result: { records, fields: [...fieldSet].map((id) => ({ id })) },
  };
}

function parseCsvToCkan(text) {
  const cleaned = String(text).trim();
  if (!cleaned) return toCkanShape([]);
  const ersteZeile = cleaned.split(/\r?\n/, 1)[0];
  if (!/[,;\t|]/.test(ersteZeile)) {
    throw new Error("Proxy-Inhalt ist kein erkennbares CSV.");
  }
  const result = Papa.parse(cleaned, {
    header: true,
    skipEmptyLines: "greedy",
    transformHeader: (h) => h.trim(),
  });
  if (result.errors && result.errors.length > 0) {
    const err = result.errors[0];
    throw new Error(
      `CSV-Parsing-Fehler (Zeile ${err.row + 1}): ${err.message}`,
    );
  }
  const headers = result.meta.fields || [];
  if (!headers.length || headers.every((h) => !h.length))
    throw new Error("CSV-Kopfzeile konnte nicht gelesen werden.");
  const records = result.data.map((row) => {
    const rec = {};
    headers.forEach((h) => {
      rec[h] = (row[h] ?? "").toString().trim();
    });
    return rec;
  });
  return toCkanShape(records, headers);
}

function normalizeAsCkanPayload(data) {
  if (!data) throw new Error("Leere Proxy-Antwort.");
  if (Array.isArray(data)) return toCkanShape(data);
  if (typeof data !== "object")
    throw new Error("Proxy-Antwort hat ungültiges Format.");
  // Bereits CKAN-Form mit result.records
  if (data.result && Array.isArray(data.result.records)) {
    return {
      success: typeof data.success === "boolean" ? data.success : true,
      result: data.result,
    };
  }
  if (Array.isArray(data.records)) return toCkanShape(data.records);
  return data;
}

// ── Antworttext auf CKAN-Shape normalisieren (JSON oder CSV) ───────────────
function parseDatenAntwort(responseText) {
  const trimmed = String(responseText).trim();
  if (!trimmed) throw new Error("Leere Antwort der Datenquelle.");

  if (looksLikeJson(trimmed)) {
    try {
      return normalizeAsCkanPayload(JSON.parse(trimmed));
    } catch {
      throw new Error("Antwort ist kein gültiges JSON.");
    }
  }

  // Kein JSON → als CSV versuchen
  return parseCsvToCkan(trimmed);
}

// ── Daten laden: direkt oder ueber den ODAS-Proxy (proxyAktiv) ─────────────
async function fetchDatenAlsCkan(url, configdata = {}, signal) {
  const text = await fetchOdasResource(url, configdata, { signal });
  const trimmed = String(text).trim();
  // BE-B7: PapaParse nur laden, wenn die Antwort tatsächlich CSV ist — bei
  // JSON-Antworten war der Ladewunsch bisher unnötig.
  if (trimmed && !looksLikeJson(trimmed)) await ensurePapaparse();
  return parseDatenAntwort(trimmed);
}

// ── Haupt-App-Funktion ────────────────────────────────────────────────────
function app(configdata = {}, enclosingHtmlDivElement) {
  const beUid = "i" + ++beInstanzZaehler;
  const apiurl = getOdasApiUrl(configdata, "bevoelkerung");
  const titel = configdata.titel || "Bevölkerungsentwicklung";
  const PAGE_SIZE = 25;
  let odasChart = null;
  let disposed = false;
  // F-73: Zählt Zeilen, deren WERT beim Chart-Aggregieren nicht als Zahl
  // interpretiert werden konnte und deshalb aus der Jahressumme ausgeschlossen wurden.
  let verworfeneDatensaetze = 0;
  // BE-B2: Daten-Cache je Instanz statt fensterglobal (F-55-Klasse).
  const datenCache = {};
  // BE-B3: Zustand des Chart.js-Laders.
  let chartLadeLaeuft = false;
  let chartFehler = false;
  let letzteRenderDaten = [];
  let loadController = null; // BE-B5: laufender Seitenabruf ist abbrechbar

  // F-57: Cleanup synchron unmittelbar nach den lokalen State-Deklarationen
  // registrieren, vor jeder Cache-Verarbeitung und jedem Fetch. Beim
  // Seitenwechsel setzt onPageLeave den disposed-Zustand, räumt exakt
  // odasChart ab und nullt ihn.
  // BE-B1: Vorgänger-Instanz desselben Containers zuerst abräumen — sonst leakt
  // bei Same-Page-Re-Render die alte Chart-Instanz.
  const beVorherigerCleanup = beCleanups.get(enclosingHtmlDivElement);
  if (beVorherigerCleanup) {
    try {
      beVorherigerCleanup();
    } catch (_e) {}
  }
  beCleanups.set(enclosingHtmlDivElement, function () {
    disposed = true;
    if (loadController) {
      loadController.abort();
      loadController = null;
    }
    if (odasChart) {
      odasChart.destroy();
      odasChart = null;
    }
  });

  // Variante A (F-92): Typ- und Quellenpruefung VOR dem ersten Fetch.
  const beLabel = "Bevoelkerungstabellen-API";
  if (isKeineDatenquelleKonfiguriert(apiurl)) {
    renderOdasFehler(enclosingHtmlDivElement, new Error("Keine Datenquelle konfiguriert."), { url: apiurl, label: beLabel, typLabel: "Tabellen-API mit Daten-ID", erwarteterTyp: "ckan-dkan-ds" });
    return null;
  }
  const beTypWarn = validateUrlTypErwartung(apiurl, "ckan-dkan-ds");
  if (beTypWarn) {
    renderOdasFehler(enclosingHtmlDivElement, new Error(beTypWarn), { url: apiurl, label: beLabel, typLabel: "Tabellen-API mit Daten-ID", erwarteterTyp: "ckan-dkan-ds" });
    return null;
  }

  const preferredFieldOrder = [
    "MONATSZAHL",
    "AUSPRAEGUNG",
    "JAHR",
    "MONAT",
    "WERT",
    "VORJAHRESWERT",
    "VERAEND_VORMONAT_PROZENT",
    "VERAEND_VORJAHRESMONAT_PROZENT",
    "ZWOELF_MONATE_MITTELWERT",
  ];

  const fieldLabels = {
    MONATSZAHL: "Thema",
    AUSPRAEGUNG: "Ausprägung",
    JAHR: "Jahr",
    MONAT: "Monat",
    WERT: "Wert",
    VORJAHRESWERT: "Vorjahreswert",
    VERAEND_VORMONAT_PROZENT: "Veränd. zum Vormonat (%)",
    VERAEND_VORJAHRESMONAT_PROZENT: "Veränd. zum Vorjahresmonat (%)",
    ZWOELF_MONATE_MITTELWERT: "12-Monats-Mittelwert",
  };

  function toColumnLabel(fieldName) {
    if (fieldLabels[fieldName]) return fieldLabels[fieldName];
    return String(fieldName)
      .replace(/_/g, " ")
      .toLowerCase()
      .replace(/\b\w/g, (ch) => ch.toUpperCase());
  }

  function getVisibleFields(allFields) {
    const withoutInternal = allFields.filter((f) => f !== "_id");
    const ordered = preferredFieldOrder.filter((f) =>
      withoutInternal.includes(f),
    );
    const remaining = withoutInternal.filter(
      (f) => !preferredFieldOrder.includes(f),
    );
    return [...ordered, ...remaining];
  }

  // M5: Tabellenzelle lesbar machen – Wertspalten im deutschen Zahlformat,
  // "NA" (noch nicht veröffentlicht) als „–“; JAHR/MONAT bleiben unverändert.
  function zellenText(feld, wert) {
    if (wert === "NA") return "–";
    if (wert === null || wert === undefined) return "";
    const zahlFelder = [
      "WERT",
      "VORJAHRESWERT",
      "VERAEND_VORMONAT_PROZENT",
      "VERAEND_VORJAHRESMONAT_PROZENT",
      "ZWOELF_MONATE_MITTELWERT",
    ];
    const zahl = zahlFelder.includes(feld) ? parseWert(wert) : NaN;
    return isNaN(zahl) ? String(wert) : zahl.toLocaleString("de-DE");
  }

  // M5: Jahreswert je JAHR für genau eine Zeitreihe (Thema + Ausprägung).
  // Bewegungsthemen (Geborene, Zugezogene …) liefern je Jahr eine Zeile
  // MONAT = "Summe" – sie ist der Jahreswert, die Monate werden nicht
  // zusätzlich addiert (fehlt sie im laufenden Jahr, zählt die Monatssumme).
  // Bestandsthemen (Altersgruppen, Familienstand …) haben keine Summe-Zeile:
  // Jahreswert ist der letzte gültige Monatsstand. MONAT hat das Format
  // JJJJMM; ein Jahr ohne gültigen Dezemberwert gilt als unvollständig.
  function jahresWerte(data) {
    const summe = {}, monatsSumme = {}, letzter = {}, monate = {};
    data.forEach((r) => {
      const j = r["JAHR"];
      const v = parseWert(r["WERT"]);
      if (!j || isNaN(v)) return;
      if (r["MONAT"] === "Summe") {
        summe[j] = v;
        return;
      }
      const m = parseInt(String(r["MONAT"]).slice(-2), 10) || 0;
      monatsSumme[j] = (monatsSumme[j] || 0) + v;
      if (m >= (monate[j] || 0)) {
        letzter[j] = v;
        monate[j] = m;
      }
    });
    const bewegung = Object.keys(summe).length > 0;
    const byJahr = {};
    new Set([...Object.keys(summe), ...Object.keys(letzter)]).forEach((j) => {
      byJahr[j] = !bewegung ? letzter[j] : j in summe ? summe[j] : monatsSumme[j];
    });
    return {
      byJahr,
      bewegung,
      unvollstaendig: Object.keys(byJahr).filter((j) => (monate[j] || 0) < 12),
    };
  }

  function updateLoadProgress({ loaded = 0, total = null, pages = 0 }) {
    const statusEl = enclosingHtmlDivElement.querySelector(
      `#odas-load-status-${beUid}`,
    );
    const barEl = enclosingHtmlDivElement.querySelector(
      `#odas-load-bar-${beUid}`,
    );
    const barLabelEl = enclosingHtmlDivElement.querySelector(
      `#odas-load-bar-label-${beUid}`,
    );
    if (!statusEl || !barEl || !barLabelEl) return;

    const loadedText = loaded.toLocaleString("de-DE");

    if (typeof total === "number" && total > 0) {
      const percent = Math.max(
        0,
        Math.min(100, Math.round((loaded / total) * 100)),
      );
      const totalText = total.toLocaleString("de-DE");
      barEl.classList.remove("progress-bar-striped", "progress-bar-animated");
      barEl.style.width = `${percent}%`;
      barEl.setAttribute("aria-valuenow", String(percent));
      barLabelEl.textContent = `${percent}%`;
      statusEl.textContent = `Lade Datensätze: ${loadedText} von ${totalText} (${pages} Seiten)`;
      return;
    }

    barEl.classList.add("progress-bar-striped", "progress-bar-animated");
    barEl.style.width = loaded > 0 ? "100%" : "0%";
    barEl.setAttribute("aria-valuenow", loaded > 0 ? "100" : "0");
    barLabelEl.textContent = `${loadedText}`;
    statusEl.textContent = `Lade Datensätze: ${loadedText} geladen (${pages} Seiten)`;
  }

  if (!apiurl) {
    enclosingHtmlDivElement.innerHTML =
      '<div class="alert alert-info m-3" role="alert">Es ist keine Datenquelle konfiguriert.</div>';
    return null;
  }

  // Baut die Lade-URL mit Paginierung
  function buildUrl(limit = 5000, offset = 0) {
    try {
      const u = new URL(apiurl);
      u.searchParams.set("limit", String(limit));
      u.searchParams.set("offset", String(offset));
      return u.toString();
    } catch {
      const cleaned = apiurl
        .replace(/([?&])limit=[^&]*/g, "$1")
        .replace(/([?&])offset=[^&]*/g, "$1")
        .replace(/[?&]$/, "");
      const sep = cleaned.includes("?") ? "&" : "?";
      return `${cleaned}${sep}limit=${limit}&offset=${offset}`;
    }
  }

  // Lädt alle Seiten aus CKAN (offset/limit), bis alle Datensätze geholt sind.
  async function fetchAllRecordsThroughProxy(
    batchSize = 5000,
    onProgress = () => {},
    signal,
  ) {
    const allRecords = [];
    let allFields = [];
    let offset = 0;
    let total = null;
    let pages = 0;
    const seenPageKeys = new Set();
    let ladeHinweis = "";

    onProgress({ loaded: 0, total: null, pages: 0 });

    while (true) {
      const json = await fetchDatenAlsCkan(
        buildUrl(batchSize, offset),
        configdata,
        signal,
      );
      if (!json.success) throw new Error("CKAN API Fehler.");

      const result = json.result || {};
      const pageRecords = Array.isArray(result.records) ? result.records : [];
      const pageFields = Array.isArray(result.fields) ? result.fields : [];

      if (!allFields.length && pageFields.length) {
        allFields = pageFields;
      }
      if (typeof result.total === "number" && Number.isFinite(result.total)) {
        total = result.total;
      }

      if (!pageRecords.length) {
        if (total !== null && allRecords.length < total) {
          if (!allRecords.length) {
            throw new Error("Datenbestand unvollständig: Die Quelle endet vor der angekündigten Gesamtmenge.");
          }
          // Geladenen Teilbestand gekennzeichnet zeigen statt verwerfen.
          ladeHinweis = `Datenbestand unvollständig: Die Quelle endet nach ${allRecords.length.toLocaleString("de-DE")} von ${total.toLocaleString("de-DE")} angekündigten Datensätzen. Tabelle und Diagramm zeigen nur den geladenen Teilbestand.`;
        }
        break;
      }

      // F-143: Wiederholung auch bei bekanntem total erkennen, vor der Übernahme.
      const pageKey = JSON.stringify(pageRecords.map(record => record._id ?? record.id ?? record.objectid ?? JSON.stringify(record)).sort());
      if (seenPageKeys.has(pageKey)) {
        // Mit und ohne bekannte Gesamtzahl: nutzbaren Teilbestand erhalten, aber kennzeichnen.
        const geladen = total !== null ? ` Geladen: ${allRecords.length.toLocaleString("de-DE")} von ${total.toLocaleString("de-DE")} Datensätzen.` : "";
        ladeHinweis = "Datenbestand unvollständig: Die Quelle wiederholt eine Seite." + geladen + " Tabelle und Diagramm zeigen nur den geladenen Teilbestand.";
        break;
      }
      seenPageKeys.add(pageKey);

      allRecords.push(...pageRecords);
      offset += pageRecords.length;
      pages += 1;

      onProgress({
        loaded: allRecords.length,
        total,
        pages,
      });

      if (total !== null && offset >= total) break;

      if (pages > 10000) {
        throw new Error("Zu viele Seiten beim Laden der Daten.");
      }
    }

    return {
      success: true,
      result: {
        records: allRecords,
        fields: allFields,
        total: total ?? allRecords.length,
        ladeHinweis,
      },
    };
  }

  // ── Grundgerüst rendern ────────────────────────────────────────────────
  enclosingHtmlDivElement.innerHTML = `
    <div class="container-fluid py-3">
      <h2 class="mb-1">${escapeHtml(titel)}</h2>
      <p class="text-muted small mb-1">
        ${quellenzeileHtml(configdata, apiurl)}
      </p>
      <div id="be-datenstand-wrap-${beUid}"></div>

      <div class="row g-2 mb-3">
        <div class="col-auto">
          <label class="form-label mb-0 small">Thema</label>
          <select id="odas-filter-thema-${beUid}" class="form-select form-select-sm">
            <option value="">Alle</option>
          </select>
        </div>
        <div class="col-auto">
          <label class="form-label mb-0 small">Ausprägung</label>
          <select id="odas-filter-ausp-${beUid}" class="form-select form-select-sm">
            <option value="">Alle</option>
          </select>
        </div>
        <div class="col-auto">
          <label class="form-label mb-0 small">Jahr</label>
          <select id="odas-filter-jahr-${beUid}" class="form-select form-select-sm">
            <option value="">Alle</option>
          </select>
        </div>
      </div>

      <div class="card shadow-sm mb-3">
        <div class="card-body">
          <p class="text-muted small mb-2 d-none" id="odas-chart-status-${beUid}" role="status"></p>
          <p class="text-muted mb-0 d-none" id="odas-chart-leer-${beUid}"></p>
          <div class="be-chart-box" id="odas-chart-box-${beUid}"><canvas id="odas-chart-${beUid}"></canvas></div>
          <p class="text-muted small mb-0 mt-2 d-none" id="odas-chart-hinweis-${beUid}"></p>
        </div>
      </div>

      <div class="card shadow-sm">
        <div class="card-body p-0">
          <div id="odas-table-wrap-${beUid}">
            <div class="p-4">
              <div class="small text-muted mb-2" id="odas-load-status-${beUid}">Lade Datensätze: 0 geladen (0 Seiten)</div>
              <div class="progress" role="progressbar" aria-label="Ladefortschritt Datensätze" aria-valuemin="0" aria-valuemax="100">
                <div id="odas-load-bar-${beUid}" class="progress-bar progress-bar-striped progress-bar-animated" style="width: 0%" aria-valuenow="0">
                  <span id="odas-load-bar-label-${beUid}">0</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div id="be-ladehinweis-${beUid}"></div>
      <p class="text-muted small mt-2" id="odas-count-${beUid}"></p>
      <div id="be-methodik-wrap-${beUid}"></div>
      <div id="be-weitere-infos-wrap-${beUid}"></div>
    </div>`;

  // Schale 4: Datenfrische-Indikator und Weitere Informationen
  const datenStandVal = String(configdata.datenStand || "").trim();
  if (datenStandVal) {
    const dsel = enclosingHtmlDivElement.querySelector(
      `#be-datenstand-wrap-${beUid}`,
    );
    if (dsel) dsel.innerHTML = '<div class="text-muted small mb-2">' + escapeHtml(datenStandVal) + '</div>';
  }
  const methodikHtml = renderMethodikbox(configdata, beUid);
  if (methodikHtml) {
    const mel = enclosingHtmlDivElement.querySelector(
      `#be-methodik-wrap-${beUid}`,
    );
    if (mel) mel.innerHTML = methodikHtml;
  }
  const weitereInfosHtml = renderWeitereInfos(configdata);
  if (weitereInfosHtml) {
    const wel = enclosingHtmlDivElement.querySelector(
      `#be-weitere-infos-wrap-${beUid}`,
    );
    if (wel) wel.innerHTML = weitereInfosHtml;
  }

  function processRecords(json) {
    json = { ...json, result: breiteTabelleZuLang(json.result) };
    const jahresTabelle = json.result.jahresTabelle === true;
    const warning = enclosingHtmlDivElement.querySelector(`#be-ladehinweis-${beUid}`);
    if (warning) warning.innerHTML = json.result.ladeHinweis
      ? '<div class="alert alert-warning" role="alert">' + escapeHtml(json.result.ladeHinweis) + '</div>' : '';
    const records = json.result.records;
    const allFields = json.result.fields
      .map((f) => f.id)
      .filter((f) => f !== "_full_text");
    const visibleFields = getVisibleFields(allFields)
      .filter((f) => !(jahresTabelle && f === "MONAT"));
    let currentPage = 1;

    if (!records || !records.length) {
      enclosingHtmlDivElement.querySelector(
        `#odas-table-wrap-${beUid}`,
      ).innerHTML =
        '<div class="alert alert-info m-3" role="alert">Keine Datensätze gefunden.</div>';
      return;
    }

    // Unique-Werte für Filter
    function uniqueSorted(vals) {
      return [...new Set(vals)].sort((a, b) => {
        const na = Number(a),
          nb = Number(b);
        return !isNaN(na) && !isNaN(nb)
          ? na - nb
          : String(a).localeCompare(String(b), "de");
      });
    }
    function fillSelect(id, vals) {
      const sel = enclosingHtmlDivElement.querySelector(id);
      if (!sel) return;
      uniqueSorted(vals).forEach((v) => {
        const o = document.createElement("option");
        o.value = o.textContent = v;
        sel.appendChild(o);
      });
    }

    // Vor dem Befüllen die alten Optionen entfernen (außer der ersten "Alle" Option)
    [
      `#odas-filter-thema-${beUid}`,
      `#odas-filter-ausp-${beUid}`,
      `#odas-filter-jahr-${beUid}`,
    ].forEach((id) => {
      const sel = enclosingHtmlDivElement.querySelector(id);
      if (sel) {
        while (sel.options.length > 1) {
          sel.remove(1);
        }
      }
    });

    fillSelect(
      `#odas-filter-thema-${beUid}`,
      records.map((r) => r["MONATSZAHL"]),
    );
    fillSelect(
      `#odas-filter-ausp-${beUid}`,
      records.map((r) => r["AUSPRAEGUNG"]),
    );
    fillSelect(
      `#odas-filter-jahr-${beUid}`,
      records.map((r) => r["JAHR"]),
    );

    // ── Render-Funktion ────────────────────────────────────────────────
    function render(data) {
      const totalPages = Math.max(1, Math.ceil(data.length / PAGE_SIZE));
      currentPage = Math.min(Math.max(currentPage, 1), totalPages);
      const pageStart = (currentPage - 1) * PAGE_SIZE;
      const pageData = data.slice(pageStart, pageStart + PAGE_SIZE);

      // Tabelle
      const header = visibleFields
        .map(
          (f) =>
            `<th class="text-nowrap" title="${escapeHtml(f)}">${escapeHtml(toColumnLabel(f))}</th>`,
        )
        .join("");
      const rows = pageData
        .map(
          (r) =>
            "<tr>" +
            visibleFields
              .map((f) => `<td title="${escapeHtml(zellenText(f, r[f]))}">${escapeHtml(zellenText(f, r[f]))}</td>`)
              .join("") +
            "</tr>",
        )
        .join("");

      enclosingHtmlDivElement.querySelector(
        `#odas-table-wrap-${beUid}`,
      ).innerHTML = `
        <div class="d-flex flex-wrap gap-2 justify-content-between align-items-center px-3 pt-3 pb-2">
          <div class="small text-muted">Zeige ${data.length === 0 ? 0 : pageStart + 1}–${Math.min(pageStart + PAGE_SIZE, data.length)} von ${data.length} Datensätzen</div>
          <div class="btn-group btn-group-sm" role="group" aria-label="Tabellen-Paginierung">
            <button class="btn btn-outline-secondary" id="odas-prev-page-${beUid}" ${currentPage === 1 ? "disabled" : ""}>Zurück</button>
            <button class="btn btn-outline-secondary disabled" id="odas-page-info-${beUid}">Seite ${currentPage}/${totalPages}</button>
            <button class="btn btn-outline-secondary" id="odas-next-page-${beUid}" ${currentPage === totalPages ? "disabled" : ""}>Weiter</button>
          </div>
        </div>
        <div class="table-responsive odas-table-responsive">
          <table class="table table-sm table-hover table-striped mb-0 odas-data-table">
            <thead class="table-dark"><tr>${header}</tr></thead>
            <tbody>${rows}</tbody>
          </table>
        </div>`;

      const letzterMonat = jahresTabelle ? "" : letzterVeroeffentlichterMonat(data);
      enclosingHtmlDivElement.querySelector(
        `#odas-count-${beUid}`,
      ).textContent = `${data.length} Datensätze.` + (letzterMonat
        ? ` Letzter veröffentlichter Monat in dieser Auswahl: ${formatMonat(letzterMonat)}.`
        : "");

      const prevBtn = enclosingHtmlDivElement.querySelector(
        `#odas-prev-page-${beUid}`,
      );
      const nextBtn = enclosingHtmlDivElement.querySelector(
        `#odas-next-page-${beUid}`,
      );
      if (prevBtn)
        prevBtn.addEventListener("click", () => {
          if (currentPage > 1) {
            currentPage -= 1;
            render(data);
          }
        });
      if (nextBtn)
        nextBtn.addEventListener("click", () => {
          if (currentPage < totalPages) {
            currentPage += 1;
            render(data);
          }
        });

      letzteRenderDaten = data;
      renderChart(data);
    }

    // Chart: Jahreswert je JAHR (M5: jahresWerte) — aus render() ausgelagert (BE-B3).
    function renderChart(data) {
      // M5: Ein Jahresverlauf ist nur für genau eine Zeitreihe sinnvoll –
      // Themen bzw. Ausprägungen zu summieren ergäbe fachlich sinnlose Werte.
      const themen = new Set(data.map((r) => r["MONATSZAHL"]));
      const auspraegungen = new Set(data.map((r) => r["AUSPRAEGUNG"]));
      const leerText = themen.size > 1
        ? "Bitte ein Thema wählen, um den Verlauf zu sehen."
        : auspraegungen.size > 1
          ? "Bitte eine Ausprägung wählen, um den Verlauf zu sehen."
          : "";
      const leerEl = enclosingHtmlDivElement.querySelector(
        `#odas-chart-leer-${beUid}`,
      );
      const boxEl = enclosingHtmlDivElement.querySelector(
        `#odas-chart-box-${beUid}`,
      );
      if (leerEl) {
        leerEl.textContent = leerText;
        leerEl.classList[leerText ? "remove" : "add"]("d-none");
      }
      if (boxEl) boxEl.classList[leerText ? "add" : "remove"]("d-none");
      if (leerText) {
        if (odasChart) {
          odasChart.destroy();
          odasChart = null;
        }
        zeigeChartStatus("", "");
        const hinweisLeerEl = enclosingHtmlDivElement.querySelector(
          `#odas-chart-hinweis-${beUid}`,
        );
        if (hinweisLeerEl) hinweisLeerEl.classList.add("d-none");
        return;
      }
      // Chart.js erst bei Bedarf laden: mit Wartezustand und Fehlerpfad,
      // statt das Diagramm stillschweigend wegzulassen.
      if (typeof Chart === "undefined") {
        if (chartFehler) {
          zeigeChartStatus("Diagramm konnte nicht geladen werden.", "fehler");
          return;
        }
        if (!chartLadeLaeuft) {
          chartLadeLaeuft = true;
          zeigeChartStatus("Diagramm wird geladen \u2026", "info");
          ladeChartJs().then(
            function () {
              chartLadeLaeuft = false;
              if (disposed) return;
              zeigeChartStatus("", "");
              renderChart(letzteRenderDaten);
            },
            function () {
              chartLadeLaeuft = false;
              chartFehler = true;
              if (disposed) return;
              zeigeChartStatus("Diagramm konnte nicht geladen werden.", "fehler");
            },
          );
        }
        return;
      }
      {
        // F-73: Zeilen ohne gültigen WERT zählen statt sie kommentarlos zu verwerfen.
        verworfeneDatensaetze = data.filter((r) => isNaN(parseWert(r["WERT"]))).length;
        const { byJahr, bewegung, unvollstaendig } = jahresWerte(data);
        const jahre = Object.keys(byJahr).sort();
        const werte = jahre.map((j) => byJahr[j]);
        // M5: unvollständige Jahre (laufendes Jahr) beschriftet und gestrichelt statt als Abfall.
        const labels = jahre.map((j) =>
          unvollstaendig.includes(j) ? [j, "(unvollständig)"] : j,
        );
        const hinweisEl = enclosingHtmlDivElement.querySelector(
          `#odas-chart-hinweis-${beUid}`,
        );
        if (hinweisEl) {
          const hinweise = [];
          if (unvollstaendig.length) {
            hinweise.push(`${unvollstaendig.join(", ")} unvollständig (gestrichelt): noch nicht alle Monate veröffentlicht.`);
          }
          if (verworfeneDatensaetze > 0) {
            hinweise.push(`${verworfeneDatensaetze} von ${data.length} Datensätzen ohne gültigen Wert wurden nicht berücksichtigt.`);
          }
          hinweisEl.textContent = hinweise.join(" ");
          hinweisEl.classList[hinweise.length ? "remove" : "add"]("d-none");
        }
        const canvas = enclosingHtmlDivElement.querySelector(
          `#odas-chart-${beUid}`,
        );
        if (canvas) {
          if (odasChart) odasChart.destroy();
          odasChart = new Chart(canvas.getContext("2d"), {
            type: "line",
            data: {
              labels,
              datasets: [
                {
                  label: jahresTabelle ? "Jahreswert" : bewegung ? "Jahressumme" : "Letzter Monatsstand im Jahr",
                  data: werte,
                  borderColor: "rgba(13,110,253,1)",
                  backgroundColor: "rgba(13,110,253,0.1)",
                  fill: true,
                  tension: 0.3,
                  segment: {
                    borderDash: (c) =>
                      unvollstaendig.includes(jahre[c.p1DataIndex]) ? [6, 4] : undefined,
                  },
                },
              ],
            },
            options: {
              responsive: true,
              maintainAspectRatio: false,
              plugins: {
                title: { display: true, text: `${titel} – Jahresverlauf` },
              },
              scales: { y: { beginAtZero: false } },
            },
          });
        }
      }
    }

    // Ausprägungsliste auf das gewählte Thema einschränken; eine nicht mehr
    // passende Wahl springt auf „Alle“ zurück.
    function aktualisiereAuspraegungen(thema) {
      const sel = enclosingHtmlDivElement.querySelector(`#odas-filter-ausp-${beUid}`);
      if (!sel) return;
      const bisher = sel.value;
      const werte = auspraegungenZuThema(records, thema);
      while (sel.options.length > 1) sel.remove(1);
      fillSelect(`#odas-filter-ausp-${beUid}`, werte);
      sel.value = werte.map(String).includes(bisher) ? bisher : "";
    }

    // ── Filter-Logik ───────────────────────────────────────────────────
    function getFiltered() {
      const fT =
        enclosingHtmlDivElement.querySelector(`#odas-filter-thema-${beUid}`)
          ?.value || "";
      const fA =
        enclosingHtmlDivElement.querySelector(`#odas-filter-ausp-${beUid}`)
          ?.value || "";
      const fJ =
        enclosingHtmlDivElement.querySelector(`#odas-filter-jahr-${beUid}`)
          ?.value || "";
      return records.filter(
        (r) =>
          (!fT || String(r["MONATSZAHL"]) === fT) &&
          (!fA || String(r["AUSPRAEGUNG"]) === fA) &&
          (!fJ || String(r["JAHR"]) === fJ),
      );
    }

    [
      `#odas-filter-thema-${beUid}`,
      `#odas-filter-ausp-${beUid}`,
      `#odas-filter-jahr-${beUid}`,
    ].forEach((id) => {
      const el = enclosingHtmlDivElement.querySelector(id);
      if (el)
        el.addEventListener("change", () => {
          currentPage = 1;
          if (id === `#odas-filter-thema-${beUid}`) aktualisiereAuspraegungen(el.value);
          render(getFiltered());
        });
    });

    // Erstmals rendern
    render(records);
  }

  // ── Chart.js dynamisch laden (BE-B3) ───────────────────────────────────
  // Vorher hing Chart.js statisch in addToHead() ohne onload/onerror; fehlte
  // die Bibliothek beim ersten Render, fehlte das Diagramm dauerhaft und ohne
  // Hinweis. Jetzt: Loader mit Rückmeldung, Wartezustand und Fehlerpfad.
  function ladeChartJs() {
    return new Promise(function (resolve, reject) {
      if (typeof Chart !== "undefined") {
        resolve();
        return;
      }
      const src = "vendor/chartjs/chart.umd.min.js";
      const fehler = function () {
        reject(new Error("Chart.js konnte nicht geladen werden."));
      };
      const vorhanden = document.querySelector('script[src="' + src + '"]');
      if (vorhanden) {
        if (vorhanden.beGeladen) {
          resolve();
          return;
        }
        vorhanden.addEventListener("load", function () { resolve(); });
        vorhanden.addEventListener("error", fehler);
        return;
      }
      const script = document.createElement("script");
      script.id = "odas-chartjs-script";
      script.src = src;
      script.onload = function () {
        script.beGeladen = true;
        resolve();
      };
      script.onerror = fehler;
      document.head.appendChild(script);
    });
  }

  function zeigeChartStatus(text, art) {
    const el = enclosingHtmlDivElement.querySelector(
      `#odas-chart-status-${beUid}`,
    );
    if (!el) return;
    if (!text) {
      el.textContent = "";
      el.classList.add("d-none");
      el.classList.remove("text-danger");
      return;
    }
    el.textContent = text;
    el.classList.remove("d-none");
    el.classList.toggle("text-danger", art === "fehler");
  }

  // ── Daten laden ────────────────────────────────────────────────────────
  if (datenCache[apiurl]) {
    processRecords(datenCache[apiurl]);
  } else {
    loadController = new AbortController();
    fetchAllRecordsThroughProxy(5000, updateLoadProgress, loadController.signal)
      .then((json) => {
        if (disposed) return; // F-57: nach Seitenwechsel nicht mehr in den Cache schreiben/rendern
        if (!json.success) throw new Error("CKAN API Fehler.");
        datenCache[apiurl] = json;
        processRecords(json);
      })
      .catch((err) => {
        if (disposed) return; // F-57: nach Seitenwechsel keine Fehleranzeige mehr
        const tableWrap = enclosingHtmlDivElement.querySelector(
          `#odas-table-wrap-${beUid}`,
        );
        if (tableWrap) {
          renderOdasFehler(tableWrap, err, {
            url: apiurl,
            label: "Bevölkerungstabellen-API",
            typLabel: "Tabellen-API mit Daten-ID",
            erwarteterTyp: "ckan-dkan-ds",
          });
        }
      });
  }

  return null;
}

/*
 * Laedt Bibliotheken in den <head>.
 * BE-B3: Chart.js wird nicht mehr hier geladen, sondern per ladeChartJs().
 * IMMER am Ende der Datei, AUSSERHALB von app().
 */
function addToHead() {
  return ``;
}
