# Changelog

Alle nennenswerten Änderungen an diesem Projekt. Format nach
[Keep a Changelog](https://keepachangelog.com/de/1.1.0/),
Versionierung nach [Semantic Versioning](https://semver.org/lang/de/).

## [1.1.0] – 2026-12-10

### Behoben
- Seiten, die die Erweiterung geöffnet hat, öffnen bei Klicks keine
  weiteren Fenster/Tabs mehr. Die Erweiterung merkt sich diese Tabs
  (`storage.session`) und bleibt dort inaktiv.
- Links mit `href="#"` (z. B. Menü-Aufklapper auf dkd.de) werden nicht
  mehr umgeleitet, sondern funktionieren wieder.
- Klick-Handler der Seite laufen wieder: Die Erweiterung reagiert erst
  danach und nur, wenn die Seite den Klick nicht selbst behandelt hat.

### Hinzugefügt
- Tests mit vitest + jsdom (`npm test`).

## [1.0.0] – 2026-12-10

### Hinzugefügt
- Linkklicks auf ausgewählten Domains öffnen sich in einem neuen Fenster
  oder Tab (in den Einstellungen wählbar, Standard: Fenster).
- Toolbar-Symbol schaltet die aktuelle Domain an/aus, ON-Badge zeigt den
  Status.
- Einstellungsseite mit Domainliste und Modus-Auswahl.
- Signiert über addons.mozilla.org (Unlisted), Firefox 142 oder neuer.

[1.1.0]: https://github.com/dkd-dobberkau/links-neues-fenster/releases/tag/v1.1.0
[1.0.0]: https://github.com/dkd-dobberkau/links-neues-fenster/releases/tag/v1.0.0
