# Links in neuem Fenster/Tab

Firefox-Erweiterung (Manifest V3), die auf ausgewählten Domains jeden
normalen Linkklick in einem **neuen Fenster** oder **neuen Tab** öffnet.

## Was es tut

- Pro Domain an- und abschaltbar, Subdomains sind automatisch
  eingeschlossen (`example.com` gilt auch für `docs.example.com`).
- Klick auf das Toolbar-Symbol schaltet die aktuelle Domain an oder aus.
  Ist sie aktiv, zeigt das Symbol ein grünes **ON**-Badge.
- Nur der normale Linksklick wird umgeleitet. Strg/Cmd/Shift/Alt-Klick,
  Mittelklick, Download-Links und Sprünge auf derselben Seite (auch
  `href="#"`, z. B. Menü-Aufklapper) verhalten sich wie gewohnt.
- Die Seite reagiert zuerst: Behandelt sie den Klick selbst per
  JavaScript (Menüs, Overlays, Filter), leitet die Erweiterung nicht um.
- Seiten, die die Erweiterung selbst geöffnet hat, bleiben unberührt.
  Klicks dort öffnen also keine weiteren Fenster oder Tabs.
- Keine Netzwerkzugriffe, keine Datenerhebung. Die Domainliste liegt nur
  lokal in `browser.storage.local`.

## Einstellungen

`about:addons` → **Links in neuem Fenster/Tab** → **⋯ → Einstellungen**

- **Domainliste:** eine Domain pro Zeile. `https://`, `www.` und Pfade
  werden beim Speichern entfernt.
- **Links öffnen in:** *Neuem Fenster* (Standard) oder *Neuem Tab*. Der
  Tab öffnet sich direkt neben dem aktuellen.

## Installation

Benötigt **Firefox 142 oder neuer**.

### Signierte Version (dauerhaft)

Die `.xpi` aus `web-ext-artifacts/` per Drag-and-drop in Firefox ziehen
oder über `about:addons` → Zahnrad → **Add-on aus Datei installieren…**.

### Entwicklung (temporär)

1. `about:debugging#/runtime/this-firefox` öffnen
2. **„Temporäres Add-on laden…“** klicken
3. `manifest.json` aus diesem Ordner auswählen

Temporär geladene Add-ons verschwinden beim Neustart von Firefox.

Tests (vitest + jsdom):

```sh
npm test
```

Alternativ in einem frischen Profil starten:

```sh
npm install
npm run start:firefox
```

## Signieren (Unlisted)

Die Erweiterung wird über addons.mozilla.org als **Unlisted** signiert.
Sie erscheint also nicht im Store, die `.xpi` wird selbst verteilt.

1. API-Schlüssel unter
   https://addons.mozilla.org/developers/addon/api/key/ erzeugen.
2. `.env.example` nach `.env` kopieren und die Schlüssel eintragen:
   ```sh
   cp .env.example .env
   ```
   `.env` ist per `.gitignore` vom Repo und per `web-ext-config.cjs` vom
   Add-on-Paket ausgeschlossen. `npm run sign` lädt die Datei über
   `node --env-file` (Node 20.6 oder neuer).
3. Prüfen und signieren:
   ```sh
   npm run lint:ext
   npm run sign
   ```
   Die signierte `.xpi` landet in `web-ext-artifacts/`.

Vor jeder neuen Signierung die `version` in `manifest.json` und
`package.json` erhöhen, denn AMO lehnt bereits verwendete Versionen ab.

## Dateien

| Datei | Zweck |
|---|---|
| `manifest.json` | Erweiterungs-Manifest |
| `background.js` | Toolbar-Klick, Badge, öffnet neue Fenster/Tabs |
| `content.js` | fängt Linkklicks auf aktiven Domains ab |
| `options.html` / `options.js` | Einstellungsseite |
| `test/` | Tests für Content-Script und Hintergrundskript |
| `icon.svg` | Quelle für `icons/*.png` |

Icons neu erzeugen:

```sh
for s in 16 32 48 128; do rsvg-convert -w $s -h $s icon.svg -o icons/icon-$s.png; done
```

## Lizenz

MIT, siehe [LICENSE](LICENSE).
