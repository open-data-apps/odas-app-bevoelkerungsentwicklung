const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

// Funktionen aus app.js extrahieren (Klammerbilanz, wie jahreswerte.test.cjs) und im vm ausführen.
const src = fs.readFileSync(path.join(__dirname, "../app/app.js"), "utf8");
function funktion(name) {
  const start = src.indexOf(`function ${name}(`);
  assert.ok(start >= 0, `${name} nicht in app.js gefunden`);
  let depth = 0, end = src.indexOf(") {", start) + 2;
  for (let i = end; i < src.length; i++) {
    if (src[i] === "{") depth++;
    if (src[i] === "}" && --depth === 0) { end = i + 1; break; }
  }
  return src.slice(start, end);
}
const ctx = vm.createContext({ URL });
vm.runInContext(["parseWert", "jahresWerte", "breiteTabelleZuLang", "quellenzeileHtml", "escapeHtml", "safeHttpUrl"].map(funktion).join("\n"), ctx);
// Objekte aus dem vm haben fremde Prototypen; für deepEqual in normale Objekte umwandeln.
const plain = (x) => JSON.parse(JSON.stringify(x));

const muenchen = { records: [{ MONATSZAHL: "X", AUSPRAEGUNG: "insgesamt", JAHR: "2024", MONAT: "202412", WERT: "5" }],
  fields: [{ id: "_id" }, { id: "MONATSZAHL" }, { id: "AUSPRAEGUNG" }, { id: "JAHR" }, { id: "MONAT" }, { id: "WERT" }] };
const ettlingen = { records: [
    { _id: 1, Jahr: "2015", Lebendgeborene: "279", Gestorbene: "442" },
    { _id: 2, Jahr: "2016", Lebendgeborene: "301", Gestorbene: "-" }],
  fields: [{ id: "_id" }, { id: "Jahr" }, { id: "Lebendgeborene" }, { id: "Gestorbene" }] };

test("Münchner Ergebnis (mit WERT) bleibt dasselbe Objekt", () => {
  assert.equal(ctx.breiteTabelleZuLang(muenchen), muenchen);
});

test("Tabelle ohne Jahr-Spalte (Ortsteile) bleibt unverändert", () => {
  const r = { records: [{ Ortsteil: "Gesamt", Gesamt_gesamt: "41127" }], fields: [{ id: "Ortsteil" }, { id: "Gesamt_gesamt" }] };
  assert.equal(ctx.breiteTabelleZuLang(r), r);
});

test("Jahrestabelle wird lang: je Kennzahl eine Zeitreihe", () => {
  const r = ctx.breiteTabelleZuLang(ettlingen);
  assert.equal(r.jahresTabelle, true);
  assert.deepEqual(plain(r.fields).map((f) => f.id), ["MONATSZAHL", "AUSPRAEGUNG", "JAHR", "MONAT", "WERT"]);
  assert.equal(r.records.length, 4);
  assert.deepEqual(plain(r.records[0]), { MONATSZAHL: "Lebendgeborene", AUSPRAEGUNG: "insgesamt", JAHR: "2015", MONAT: "201512", WERT: "279" });
  assert.ok(!r.records.some((x) => x.MONATSZAHL === "_id" || x.MONATSZAHL === "Jahr"));
});

test("jahresWerte liefert Jahreswerte; nicht numerisch ('-') fehlt nur im Diagramm", () => {
  const recs = ctx.breiteTabelleZuLang(ettlingen).records;
  const g = ctx.jahresWerte(recs.filter((x) => x.MONATSZAHL === "Gestorbene"));
  assert.deepEqual(plain(g.byJahr), { 2015: 442 });
  assert.deepEqual([...g.unvollstaendig], []);
});

test("Quellenzeile: München unverändert", () => {
  const h = ctx.quellenzeileHtml({}, "https://opendata.muenchen.de/api/3/action/datastore_search?resource_id=x");
  assert.match(h, /Statistisches Amt München/);
  assert.match(h, /dl-by-de\/2\.0/);
});

test("Quellenzeile: andere Quelle verlinkt urlDaten, ohne München", () => {
  const h = ctx.quellenzeileHtml({ urlDaten: "https://opendata.readi.de/dataset/wohnbevolkerung-2023" },
    "https://opendata.readi.de/api/3/action/datastore_search?resource_id=y");
  assert.match(h, /href="https:\/\/opendata\.readi\.de\/dataset\/wohnbevolkerung-2023"/);
  assert.doesNotMatch(h, /München/);
});

test("Quellenzeile: unsichere urlDaten fällt auf Herkunft der API-URL zurück", () => {
  const h = ctx.quellenzeileHtml({ urlDaten: "javascript:alert(1)" }, "https://opendata.readi.de/api/3/action/datastore_search?resource_id=y");
  assert.doesNotMatch(h, /javascript:/);
  assert.match(h, /href="https:\/\/opendata\.readi\.de"/);
});

test("Langtabelle mit Jahr (Jahr mehrfach, z. B. je Stadtteil) bleibt unverändert", () => {
  const r = { records: [
      { _id: 1, Jahr: "2023", Stadtteil: "Kernstadt", Anzahl: "12" },
      { _id: 2, Jahr: "2023", Stadtteil: "Bruchhausen", Anzahl: "5" }],
    fields: [{ id: "_id" }, { id: "Jahr" }, { id: "Stadtteil" }, { id: "Anzahl" }] };
  assert.equal(ctx.breiteTabelleZuLang(r), r);
});
