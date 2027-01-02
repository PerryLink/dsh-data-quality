# dsh-data-quality

> Kein Kopfrechnen mehr für das Modell bei Tabellen — Arbeitsbereichsdaten einspeisen und prüfbare Profile, Bereinigung, Schema-Verträge, Qualitäts-Gates und Berichte erhalten.

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

```sh
dsh plugin --profile web add dsh-data-quality
```

![dsh-data-quality Tool-Ergebniskarte in der DSH Web UI](docs/assets/dsh-data-quality-tool-card-2026-12-13.png)

## Überblick

`dsh-data-quality` ist ein deterministisches Datenqualitäts-Plugin für DeepSeek Harness. Sämtliche Profilierungen, Deduplizierungen, Schema-Vertragsprüfungen und die 6-Dimensionen-DAMA-Bewertung laufen in reinem TypeScript im Host-Prozess — mit 4 spezialisierten Tools, dem Befehl `/data-quality`, dem Skill `data-quality-workflow`, dem Dienst `ctx.dataQuality`, Offline-HTML-Berichten und Web-Tool-Karten.

## Schnellstart

1. Plugin im Zielprofil installieren:

```sh
dsh plugin --profile web add dsh-data-quality
```

2. Entsprechendes DSH-Profil neu starten.
3. Erster Prompt im Chat: `/data-quality Run data_profile on ./data/sales.csv to generate a 6-dimension DAMA scorecard and flag dirty rows`, anschließend bei Bedarf `data_clean`, `data_verify` oder `data_report` ausführen.

## Kernfunktionen

- **Deterministische 6-Dimensionen-DAMA-Scorecard**: Berechnet Vollständigkeit, Eindeutigkeit, Gültigkeit, Konsistenz, Aktualität und Genauigkeit in reinem TypeScript (`accuracy` bleibt ohne Schema-Vertrag explizit unbestimmt).
- **Multiformat-Einlesung**: Unterstützt CSV, TSV, JSON, JSONL und `.gz`-Archive nativ sowie `.xlsx`-Arbeitsmappen bei installiertem `ctx.officeKit`.
- **Zitierprüfung & Berichtsvergleich**: Stellt über `ctx.dataQuality` die Methoden `verifyCitations`, `verifyCitationsIn` und `compareReports` bereit, um Zahlen in Texten gegen Quelldaten zu prüfen und Verbesserungen vor/nach der Bereinigung zu vergleichen.
- **Nachvollziehbare Offline-Berichte & Web-Karten**: `data_report` erzeugt eigenständige Offline-HTML-Berichte mit Beispiel-Belegzeilen sowie strukturierte Web-UI-Karten.

## Funktionsweise

![dsh-data-quality Ablaufdiagramm](docs/assets/dsh-data-quality-flow-v5-light.svg)

Dateien werden innerhalb von `workspaceRoot` und `allowedExtensions` deterministisch eingelesen, bewertet und mit durch `evidenceRowLimit` begrenzten Belegzeilen dokumentiert; Berichte lassen sich für Vergleiche persistieren.

## Befehle, Werkzeuge & Oberfläche

| Einstieg | Typ | Zweck |
|---|---|---|
| `data_profile` | Tool | Spaltenprofile, Mischtypen, Duplikate und 6-Dimensionen-DAMA-Scorecard |
| `data_clean` | Tool | Deterministische Bereinigung nach expliziten Regeln in eine neue Ausgabedatei |
| `data_verify` | Tool | Prüfung gegen Schema-Vertrag und Qualitäts-Gates |
| `data_report` | Tool | Erstellt nachvollziehbare Markdown- oder Offline-HTML-Qualitätsberichte |
| `/data-quality` | Slash-Befehl | Schneller Start von Datenqualitätsprüfungen und Berichtsansicht |
| `data-quality-workflow` | Skill | Führt durch die Schleife „Profil → Prüfung → Bereinigung → Nachprüfung“ |

## Konfiguration

Unten stehen die 7 wichtigsten Schlüssel; alle 11 Schlüssel, Typen und Standardwerte siehe [docs/configuration.md](docs/configuration.md).

| Schlüssel | Typ | Standard | Beschreibung |
|---|---|---|---|
| `enabled` | `boolean` | `true` | Aktiviert Datenqualitäts-Tools, Befehle und Dienst |
| `maxRows` | `number` | `200000` | Maximal verarbeitete Zeilen pro Datensatz |
| `maxFileSizeMB` | `number` | `50` | Maximale Einzeldateigröße in MB |
| `evidenceRowLimit` | `number` | `20` | Maximale Belegzeilen pro Problemkategorie |
| `allowedExtensions` | `string[]` | `[".csv", ".tsv", ".json", ".jsonl", ".gz"]` | Zulässige Dateiendungen |
| `workspaceRoot` | `string` | `""` | Wurzelverzeichnis für Dateizugriffe (Standard: aktiver Arbeitsbereich) |
| `storeReports` | `boolean` | `true` | Speichert Berichte dauerhaft für spätere `compareReports`-Vergleiche |

## Sicherheitsgrenzen, Berechtigungen & bekannte Einschränkungen

- **Deklarierte Berechtigungen**: `filesystem:read`, `filesystem:write`, `session:read`, `session:write`, `native-code:none`.
- **Pfad- & Größen-Schutz**: Zugriffe bleiben auf `workspaceRoot` und `allowedExtensions` beschränkt; Dateien oberhalb von `maxFileSizeMB` oder `maxRows` werden frühzeitig abgewiesen.
- **Voraussetzung für Genauigkeit**: Ohne expliziten Schema-Vertrag oder Referenz bleibt `accuracy` unbestimmt, statt einen Wert zu erfinden.

## Kompatibilität

DSH `>=0.4.0-rc.1 <0.5.0-0` (PTC `0.4.1-alpha.1` ausgerichtet: Nur-Lese-Tools mit `isConcurrencySafe`) · Node `^24.22.3 || >=26.13.1` · Protokoll `harness-profile` · Lizenz `Apache-2.0`

## Erweiterungen & fortgeschrittene Nutzung

- **Plugin-übergreifende Zitierprüfung**: Berichts-Plugins können `ctx.dataQuality` injizieren und mit `verifyCitationsIn` Kennzahlen vor der Ausgabe gegen Tabellen prüfen.
- **Office-Integration**: Mit `ctx.officeKit` lassen sich `.xlsx`-Tabellen ohne manuellen CSV-Export direkt profilieren und prüfen.

## FAQ

**F: Warum bleibt `accuracy` in `data_profile` unbestimmt?**
Genauigkeit setzt einen externen Schema-Vertrag oder Geschäftsregeln voraus; übergeben Sie einen Vertrag an `data_verify`.

**F: Überschreibt `data_clean` die Originaldatei?**
Standardmäßig wird in eine neue Ausgabedatei geschrieben, sodass die Quelldatei für `compareReports` erhalten bleibt.

## Ökosystem & Interoperabilität

`dsh-data-quality` gehört zur PerryLink-DSH-Plugin-Familie und arbeitet nahtlos mit `dsh-office-kit` und `dsh-param-repair` zusammen. Gesamtkatalog unter [docs/family.md](docs/family.md).

## Entwicklung & Lizenz

```sh
pnpm install
pnpm run check
```

Lizenziert unter [Apache-2.0](LICENSE).
