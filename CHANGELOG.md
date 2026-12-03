# Changelog

## 1.30.0 - 2026-12-03
- DOCS: Versionsnummer 1.29.0 übersprungen, weil im Store bereits eine andere 1.29.0 auftauchte (Befund F-103).
- FEAT: Jahrestabellen werden gelesen (Spalte „Jahr“ mit einer Zeile je Jahr + eine Spalte je Kennzahl, z. B. opendata.readi.de); Tabellen mit mehrfach vorkommendem Jahr bleiben unverändert. Jede Kennzahl wird ein Thema; Tabelle ohne Monatsspalte, Diagramm „Jahreswert“. Daten mit Feld `WERT` (München) laufen unverändert.
- FIX: Die Quellenzeile nennt bei fremden Quellen nicht mehr das Statistische Amt München, sondern verlinkt `urlDaten` bzw. den Portal-Host.

## 1.28.16 - 2026-11-03
- DOCS: Lizenztexte der mitgelieferten Bibliotheken ergänzt: `app/vendor/THIRD-PARTY-NOTICES.md` nennt Version, Herkunft und Lizenz je Bibliothek, liegt im Lieferpaket (`make zip`) und ist im README-Abschnitt „Lizenz“ verlinkt. Keine Änderung an App-Code oder Konfiguration.

## 1.28.15 - 2026-11-03
- DOCS: MIT-Lizenz ergänzt: `LICENSE` liegt im Repository und im Lieferpaket (`make zip`), das README hat einen Abschnitt „Lizenz“. Keine Änderung an App-Code oder Konfiguration.
- DOCS: Alte Store-Screenshots unter `docs/screenshots/archive/2026-10-13/` entfernt; sie bleiben über den Git-Tag `archive/screenshots-2026-10-13` abrufbar.

## 1.28.14 - 2026-10-27
- FIX: „Ausprägung“ zeigt nur noch Werte des gewählten Themas. Passt eine gewählte Ausprägung nach einem Themenwechsel nicht mehr, springt sie auf „Alle“ zurück (vorher 0 Datensätze, Live-Befund 27.10.2026).
- ENH: Unter der Tabelle steht der letzte veröffentlichte Monat der aktuellen Auswahl (z. B. „März 2026“), damit ein laufendes Jahr nicht als vollständig gelesen wird.
- DOCS: Store-Katalogtext ohne Instanz-Platzhalter: Links mit Platzhalterziel erscheinen dort als Text, weil die Katalogseite keine Instanz kennt und Platzhalter nicht auflöst (Live-Befund 27.10.2026). „Über diese App“ in der App bleibt unverändert.

## 1.28.13 - 2026-10-16
- FIX: Schema: `NA` (noch nicht veröffentlicht) ist in den Zahlenfeldern als fehlender Wert erlaubt, wie die App ihn bereits als „–“ anzeigt; die Store-Datenprüfung meldete sonst Fehler.

## 1.28.12 - 2026-10-15
- FIX: Kopfzeile bei 360 px ohne Überlauf (Template): Logo- und Burger-Spalte passen sich der Breite an, das Menü-Symbol ragt nicht mehr über den rechten Rand. Keine Änderung an App-Code oder Konfiguration.

## 1.28.11 - 2026-10-15
- FIX: Jahresverlauf: Bewegungszahlen (Geborene, Zugezogene …) verwenden die Jahreszeile `MONAT = Summe` statt Monate und Summenzeile doppelt zu addieren (Geborene insgesamt 2024: 15.221 statt 30.442); Bestandszahlen (Altersgruppen, Familienstand …) zeigen den letzten Monatsstand des Jahres statt der Summe von zwölf Monatsständen. Das laufende Jahr ist als „(unvollständig)“ beschriftet, gestrichelt angebunden und unter dem Diagramm benannt.
- FIX: Ohne Themenwahl („Alle“) zeigt die App den Hinweis „Bitte ein Thema wählen, um den Verlauf zu sehen.“ statt einer Summe über alle Themen; bei mehreren Ausprägungen entsprechend „Bitte eine Ausprägung wählen …“.
- FIX: Tabelle zeigt Werte im deutschen Zahlformat (`15.221`, `-0,32`) und `NA` als „–“.
- FIX: Voreinstellung `datenStand` „Datenstand: laufend (monatlich, Statistisches Amt München)“ statt „Datenstand: 2023“; Beschreibung, Methodik-Hinweis und README beschreiben die neue Jahreswert-Logik.
- TECH: Tests für Jahreswerte und Tabellenformat (`tests/jahreswerte.test.cjs`).

## 1.28.10 - 2026-10-15
- DOCS: Neue Store-Screenshots: je drei Desktop- (1440 × 1000) und Mobile-Aufnahmen (390 × 844) der aktuellen App, aufgenommen auf der Dev-Instanz. Bisherige Bilder nach `docs/screenshots/archive/2026-10-13/` verschoben, Bildverweis im README angepasst. Keine Änderung an App-Code oder Konfiguration.

## 1.28.9 - 2026-10-15
- FIX: Mobil (bis 575 px): Das Jahresverlauf-Diagramm ist 260 px hoch statt etwa 80 px (vorher feste Canvas-Höhe mit Seitenverhältnis 300:80, die Kurve war nur ein flacher Strich). Auf größeren Bildschirmen bleibt das bisherige Seitenverhältnis.

## 1.28.8 - 2026-10-13
- FIX: Standard-Fehleranzeige gibt präzisere Tipps: ein „Failed to fetch“ ohne Proxy-Kontext erhält einen Netzwerk-Hinweis statt `proxyAktiv`; der 404-Hinweis gilt nur noch für echte HTTP-404-Antworten und nennt den lokal fehlenden Proxy/Relay statt pauschal „Datensatz auf dem Portal nicht gefunden“.

## 1.28.7 - 2026-10-13
- FIX: F-143 (Nachbesserung): Endet die Quelle vor der angekündigten Gesamtzahl oder wiederholt sie eine Seite, zeigt die App den geladenen Teilbestand mit Hinweis („x von y“) statt eines Fehlers; ohne geladene Datensätze bleibt es ein Fehler.

## 1.28.6 - 2026-10-13
- FIX: `assets/schema.json`: `MONAT` als `string` mit Muster JJJJMM statt `yearmonth` mit eigenem Format `%Y%m` (nach Table Schema v1 nicht erlaubt; der Store konnte das Schema nicht laden).

## 1.28.5 - 2026-10-08
- FIX: F-143: Seitenwiederholungen auch bei bekannter Gesamtmenge erkennen; vorzeitiges Ende als unvollständigen Datenbestand melden, statt falsche Summen auszugeben.

## 1.28.4 - 2026-10-02
- ENH: Verwendete ODAS-Dienste in `odas-services` deklariert.

## 1.28.3 - 2026-09-10
- **FIX:** Same-Page-Re-Render räumt Vorgänger-Instanz ab (BE-B1) — die alte Chart-Instanz leakt nicht mehr.
- **FIX:** Daten-Cache ist instanzlokal statt fensterglobal (BE-B2). `window._odas_cachedDevelopmentRecordsMap` war der letzte `window`-Cache im Portfolio.
- **FIX:** Chart.js wird per Loader mit `onload`/`onerror` geladen (BE-B3). Vorher hing es statisch in `addToHead()` ohne Fehlerpfad: fehlte die Bibliothek beim ersten Render, fehlte das Diagramm dauerhaft und ohne Hinweis. Jetzt gibt es Wartezustand und Fehlermeldung.
- **FIX:** Deutsche Zahlformate werden korrekt gelesen (BE-B4): `1.234,5` ergab vorher still `1.234`. Zeilen ohne gültigen Wert werden dabei als verworfen gezählt (F-73) statt zu `0` zu werden.
- **FIX:** Laufender Seitenabruf ist per `AbortController` abbrechbar (BE-B5); `fetchOdasResource` reicht `signal` durch und wirft `AbortError` unverpackt.
- **TECH:** `isLeerErgebnis` entfernt; PapaParse wird nur noch geladen, wenn die Antwort wirklich CSV ist (BE-B7); `addToHead` gibt `""` zurück. `fetchOdasJson` (helpercheck-Vertrag) und der `!apiurl`-Zweig (String-Vertrag von `check-three-states`) bleiben bewusst erhalten.

## 1.28.2 - 2026-09-08
- **FIX:** Variante-A-Verdrahtung (F-92): `validateUrlTypErwartung` vor dem ersten Fetch (ckan-dkan-ds) und `renderOdasFehler` im Catch-Pfad; Fixture des Lifecycle-Tests auf `datastore_search?resource_id=` umgestellt. (1.28.1 -> 1.28.2)

## 1.28.1 - 2026-09-07
- **FIX:** Frictionless-Härtung: `assets/schema.json` mit Titeln, echten Typen (`year`/`yearmonth`/`number`) und Fachbeschreibungen; `daten.beispiel`/`beispiel-url` befüllt; `urlDaten`-Default gesetzt. JSON-Default bleibt (4B-Entscheid): CKAN-Hülle ist per Store-Validator nicht grün validierbar, dokumentierte Ausnahme.

## 1.28.0 - 2026-08-25
- **CHG:** Proxy-Aufruf sendet die vollständige Ziel-URL statt nur Pfad+Query, damit die neue Origin-Allowlist-Prüfung der ODAS-Plattform greift (bisher implizite Auflösung gegen den ersten konfigurierten `apiurl`).
- **FIX:** Tote Anbieter-Shortcodes in Kontakt/Impressum ersetzt (`{{odp.anbieter.url-extern}}` → `{{odp.anbieter.url}}`, `tel:{{odp.anbieter.telcode}}` → `tel:{{odp.anbieter.tel}}`).


## 1.27.0 - 2026-08-22
- **CHG:** `version` in `app-package.json` zu `app-version` umbenannt.
- **ENH:** Top-Level-Feld `app-package-version` ergänzt (Wert `"2"`: mehrere benannte API-URLs über `instanz-config.apiurls`).

## 1.26.0 - 2026-08-21
- **CHG:** Skalares `apiurl` durch das Array-Feld `apiurls` ersetzt (`typ: "array"`, Eintrag `bevoelkerung`). Neuer Standard portfolioweit; `apiurl` entfällt. `app.js` liest die Datenquelle jetzt über `getOdasApiUrl(configdata, "bevoelkerung")`.

## 1.25.0 - 2026-08-20
- Markdown-Metadaten: Paketbeschreibungen auf echtes Markdown umgestellt, exakte Identität Top-Level/Instanz hergestellt, lokale HTML-Fixture semantisch gespiegelt.

## 1.24.0 - 2026-08-20
- FIX: Generierte IDs (`odas-filter-*`, `odas-chart`) tragen jetzt durchgängig die Instanzkennung (F-71)
- FIX: Zeilen mit ungültigem `WERT` werden jetzt gezählt und als Hinweis angezeigt statt kommentarlos verworfen (F-73)

## 1.23.0 - 2026-08-17
- `fetchOdasJson()` wirft jetzt bei nicht-JSON-Antworten (CSV, HTML, leerer Body) eine sprechende Konfigurationsfehlermeldung statt der rohen `JSON.parse`-Parserfehlermeldung (F-66)
- `urlDaten` zeigte auf einen nicht mehr existierenden Host (`offenedaten.esslingen.de`/`open-data-esslingen.de`, NXDOMAIN) bzw. auf den Platzhalter `.../testdaten` (HTTP 404) — jetzt auf die reale Datensatz-Landingpage der tatsächlich konfigurierten `apiurl`-Quelle verweisend, live per HTTP-Abruf verifiziert (F-67)

## 1.22.0 - 2026-08-17
- **CHG:** `instanz-config`-`category`-Vokabular auf Deutsch umgestellt (`allgemein`, `beschreibung`, `datenherkunft`, `kontakt-rechtliches`, `sonstiges`); die entfallenen Kategorien `metrics` und `advanced` wurden auf `beschreibung` bzw. `sonstiges` verteilt

## 1.21.0 - 2026-08-13
- FIX: Lifecycle-Ressourcen-Cleanup (F-57): iterierbare `beCleanups`-Map-Registry je Container plus top-level `onPageLeave()` räumen die erzeugte Chart-Instanz beim Seitenwechsel ab; verspätete Fetch-Erfolge/-Fehler nach dem Leave sind über einen `disposed`-Guard wirkungslos (kein Cache-Schreiben/Rendern, keine Fehleranzeige)

## 1.20.0 - 2026-08-12
- FIX: `app/index.html` auf den Template-Stand (F-47): Datei byte-gleich aus `oda-generic` übernommen — gültiges HTML, deutsche ARIA-Labels, Footer im Body; Titel und Fußzeile bleiben Platzhalter und werden zur Laufzeit aus der Instanz-Config überschrieben

## 1.19.0 - 2026-08-11
- FIX: Wiederholungsseite wird vor dem Einfügen erkannt — der seenPageKeys-Fallback in `fetchAllRecordsThroughProxy` prüft die Seitenwiederholung jetzt vor `allRecords.push(...)`, keine doppelten Records bei einem offset-ignorierenden CKAN-Endpunkt ohne `total`

## 1.18.0 - 2026-08-11
- FIX: CSV-Parsing auf PapaParse 5.4.1 umgestellt (F-40): `parseCsvToCkan` nutzt jetzt `Papa.parse` mit `header: true`, `skipEmptyLines: "greedy"` und Delimiter-Auto-Detect; gequotete Felder mit Zeilenumbruch werden RFC-4180-konform geparst; PapaParse-Fehler werden als sichtbarer Fehler gemeldet statt still übergangen; `toCkanShape` bleibt unverändert, die Alt-Helfer `parseDelimitedLine`/`detectDelimiter` entfallen

## 1.17.0 - 2026-08-07
- FIX: Bootstrap-Ziele der Methodik-Box instanzeindeutig machen (F-32) — `data-bs-target`, `aria-controls` und die Panel-ID der Methodik-Box tragen jetzt eine Instanzkennung (`-i1`, `-i2`, …); zwei App-Instanzen auf einer Seite kollidieren beim Auf- und Zuklappen der Methodik-Box nicht mehr

## 1.16.0 - 2026-08-07
- FIX: Fensterglobale `window._odasChart` durch Instanz-State ersetzt (Bestandsfehler) — das Chart.js-Objekt liegt jetzt in einer Closure-Variable pro App-Instanz statt dokumentweit; mehrere App-Instanzen auf einer Seite zerstören sich gegenseitig nicht mehr und kollidieren auch nicht mit anderen Apps

## 1.15.0 - 2026-08-06
- FIX: Datenschutzangabe beschreibt den tatsaechlichen Stand nach dem Vendoring (Welle G)

## 1.14.0 - 2026-08-06
- FIX: Base auf Template oda-generic 1.6.0 vereinheitlicht (Hook renderPageOverride)

## 1.13.0 - 2026-08-04
- FIX: Datenschutzhinweis "Beim Aufruf kontaktierte Drittanbieter" an das Vendoring angepasst — jetzt lokal ausgelieferte Bibliotheken (Bootstrap/Leaflet/Chart.js) sind aus der Liste entfernt, weiterhin extern geladene Dienste (Kartenkacheln, Zusatzbibliotheken) bleiben genannt

## 1.12.0 - 2026-08-04
- FIX: Bootstrap, Chart.js vendored in `app/vendor/` statt von CDN geladen (F-07 Teil 2) — Standalone-Betrieb laedt diese Bibliotheken nicht mehr extern

## 1.11.0 - 2026-08-04
- FIX: Chart.js-Version vereinheitlicht auf 4.4.9 (vorher uneinheitlich gepinnt oder ganz ungepinnt, laedt bei jedem Aufruf die neueste Version) — Voraussetzung fuer das geplante Vendoring (F-07 Teil 2)

## 1.10.0 - 2026-08-04
- FIX: Drittanbieter (CDN, Kartendienste) in `datenschutz`-Default und README dokumentiert (F-07 Teil 1)
- FIX: Bootstrap CSS/JS auf einheitlich 5.3.8 gezogen (vorher gemischt 5.3.0/5.3.1 bzw. 5.3.0/5.3.0) (F-31)

## 1.9.0 - 2026-07-31
- DOC: Standalone-Anleitung individualisiert (F-10) - `proxyAktiv` ist auf `nein` zu
  **setzen** statt zu belassen; Austausch der Datenquelle als eigener Schritt ergaenzt
- DOC: Standalone als eingeschraenkt gekennzeichnet

## 1.8.0 - 2026-07-31
- CHG: Platzhalter-Titel in der lokalen Konfiguration durch den echten App-Titel ersetzt

## 1.7.0 - 2026-07-31
- FIX: Quelldaten und string-Config-Werte werden vor der HTML-Ausgabe maskiert (F-08)
- CHG: toter Konfigurationsschlüssel lizenz entfernt (F-17)
- CHG: brandingCSS und brandingCSSFile als Base-Abhängigkeiten deklariert und lokal gespiegelt (F-17)
- CHG: format.typ von "String" auf v1-sicheres "string" korrigiert (F-18)
- CHG: dropdown-Default auf Feldebene verschoben statt in format (F-18)
- CHG: daten.schema auf assets/schema.json gesetzt (F-20)

## 1.6.0 - 2026-07-30

- **FIX:** Laufzeitfehler nach dem Laden der Konfiguration werden jetzt sichtbar gemeldet; `handleRouting()` wird `await`et und besitzt einen Fehlerpfad. Bisher blieb die Seite bei einem Fehler im Seitenaufbau stumm leer
- **FIX:** `getConfigUrl()` schneidet bei einer URL ohne abschliessenden Schraegstrich nicht mehr das letzte Verzeichnis ab; die Konfiguration wird auch unter `.../app` gefunden
- **FIX:** Klick auf einen Hash-Link, der bereits die aktive Seite bezeichnet, rendert die Seite neu (`setupSamePageLinks()`) - das Logo fuehrt damit aus Unteransichten zurueck zur Startseite
- **ENH:** `app/app-base.js` ist wieder byte-identisch zum Template `oda-generic` 1.4.0; app-spezifisches Aufraeumen laeuft ueber den neuen Hook `onPageLeave(page)` in `app/app.js`
- **FIX:** Der Pfad zur Branding-CSS wird jetzt relativ zum App-Verzeichnis aufgeloest (`../assets/branding.css`); bisher wurde die Datei beim lokalen Test unterhalb von `app/` gesucht und deshalb nicht gefunden

## 1.5.0 - 2026-07-24

- **FIX:** Laufzeit-Fehlermeldung wird vor der Anzeige HTML-maskiert (`escapeHtmlForBase`); ein Fehlertext kann kein Markup mehr in die Seite einschleusen (XSS)
- **FIX:** Startseiten-Renderer wird nun `await`et; bei asynchronen Apps erscheint kein kurzzeitiges `[object Promise]` in `#main-content`

## 1.4.0 - 2026-07-23

- **ENH:** Datenabruf auf den Schalter `proxyAktiv` umgestellt; direkte Abrufe sind der Standard, der ODAS-Proxy wird nur noch bei `ja` verwendet
- **ENH:** Einfachen Standalone-Betrieb hinter Traefik mit derselben `odas-config/config.json` wie in der Entwicklung ergänzt
- **ENH:** Traefik-Anbindung auf das externe Netzwerk `proxynet`, den EntryPoint `websecure` und den Zertifikatsresolver `letsencrypt` festgelegt
- **FIX:** Proxy-Basispfad funktioniert jetzt auch bei URLs mit `index.html`; der Ziel-Pfad wird URL-kodiert
- **FIX:** Raten-Schleife über fünf Proxy-Kandidaten und zwei HTTP-Methoden entfernt
- **DOC:** `proxyAktiv` bleibt auf `ja` voreingestellt, weil opendata.muenchen.de keinen CORS-Header sendet; Standalone-Betrieb erfordert eine CORS-freigegebene Datenquelle
- **DOC:** Start über `STANDALONE=true make up` dokumentiert

## 1.1.0 - 2026-04-21

### Added

- Datenabruf über lokalen Proxy-Endpunkt `/odp-data` per POST.
- Proxy-`path` wird robust mit `encodeURIComponent(...)` übertragen.

### Fixed

- Verarbeitung von unterschiedlichen Proxy-Antworten: direkte CKAN-JSON-Antworten und JSON im `content`-Wrapper.

### Changed

- Metadaten in `app-package.json` auf die aktuelle App-Funktion angepasst.
