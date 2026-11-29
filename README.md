# Nutanix Health Check

Deutsch · [English](README.en.md)

API-basierter Health Check für Nutanix-Umgebungen (Prism Central und Prism Element): Daten sammeln, anhand eines Prüfkatalogs auswerten, Bericht als PDF oder Markdown erzeugen. Dieses Repository enthält die Dateien, um die zwei Container zu betreiben: Compose-Dateien, Vorlagen, Dokumentation und den Prüfkatalog.

| Container | Zweck | Image |
|---|---|---|
| **Health Check** | Auswertung, Berichte, Oberfläche | `ghcr.io/nucheck/nc-core` |
| **Collector** | Sammelt in einem Remote Environment lesend und erzeugt eine verschlüsselte Datei für den Import. Ohne Bewertungslogik | `ghcr.io/nucheck/nc-collector` |

Für Dienstleister, die mehrere Kunden betreuen, gibt es zusätzlich eine **Systemhaus-Variante** (mit Lizenz). Sie ist in [docs/systemhaus.md](docs/systemhaus.md) beschrieben.

## Was er leistet

- **Sammeln:** liest über die APIs von Prism Central und Prism Element, nur lesend. Entweder direkt aus dem Health Check oder mit dem Collector, der beim Kunden läuft (einmalig mit Datei oder im Dauerbetrieb nach Zeitplan).
- **Auswerten:** bewertet die Fakten anhand des Prüfkatalogs, mit Befunden und Empfehlungen. Nur was vorhanden und in Benutzung ist, wird bewertet.
- **Berichten:** Bericht als PDF oder Markdown, Vergleich zwischen Läufen, Oberfläche und Hilfe auf Deutsch und Englisch.
- **Umfang:** Ohne Lizenz sind ein Prism Central und ein Prism Element enthalten. Eine Lizenz nennt die erlaubte Anzahl (in Schritten von eins) und schaltet Zusatzmodule einzeln frei, siehe [docs/lizenz.md](docs/lizenz.md).
- **Datenschutz:** Gespeicherte Daten sind verschlüsselt, Rohdaten werden nach 12 Monaten gelöscht. Es gibt keine Telemetrie: Der Hersteller der Software erhält keine Daten. Der Collector baut nur Verbindungen nach außen auf.
- **Referenzdaten selbst gepflegt:** Lebenszyklus (EOL, EOM, EOSL) und Konfigurations-Maximums holt der Health Check regelmäßig und streng geprüft aus dem Nutanix-Portal, auch per CSV ohne Internet ([Details](docs/funktionen.md#besonderheiten-im-detail)).
- **Collectors mit Einmal-Code registrieren:** Ein Verbindungscode genügt, Schlüsselwechsel ohne Besuch beim Kunden ([docs/schnittstelle-ingest.md](docs/schnittstelle-ingest.md)).
- **Ende-zu-Ende verschlüsselte Übergabe:** Lieferungen sind für die Zentrale verschlüsselt und signiert, gespeichert wird erneut verschlüsselt.

Alle Funktionen, nach Aufgaben geordnet und mit Hinweisen zum Ausprobieren: [docs/funktionen.md](docs/funktionen.md).

## Schnellstart

**Schnellster Weg** (ohne Lizenz, ein Container):

```sh
mkdir nucheck && cd nucheck
curl -fsSLO https://raw.githubusercontent.com/nucheck/nucheck/main/docker-compose.community.yml
printf 'HC_MASTER_KEY=%s\nHC_ADMIN_PASSWORD=%s\n' "$(openssl rand -base64 32)" "$(openssl rand -base64 18)" > .env
chmod 600 .env
docker compose -f docker-compose.community.yml up -d
```

Danach `https://localhost:8443`, Benutzer `admin`, das Passwort steht in `.env`. Mehr dazu in [docs/deployment.md](docs/deployment.md).

**Health Check** (Kundenumgebung). Die Dateien `docker-compose.yml` und `.env.example` aus diesem Repository, dazu Docker mit Compose. In `.env.prod` den Hauptschlüssel `HC_MASTER_KEY` (`openssl rand -base64 32`, sicher aufbewahren, ohne ihn sind die Daten unlesbar) und das Passwort `HC_ADMIN_PASSWORD` eintragen:

```sh
cp .env.example .env.prod
docker compose -p prod --env-file .env.prod pull
docker compose -p prod --env-file .env.prod up -d      # https://localhost:8443
```

**Collector einmalig** (mit dem Import-Schlüssel des Dienstleisters):

```sh
docker run --rm -p 8443:8443 -e HC_IMPORT_KEY='NTXHC-IMPORT1.…' ghcr.io/nucheck/nc-collector
```

Schritt für Schritt, mit Zertifikat, Update, Datensicherung und Dauerbetrieb des Collectors: [docs/deployment.md](docs/deployment.md).

## Dokumentation

| Dokument | Inhalt |
|---|---|
| [docs/funktionen.md](docs/funktionen.md) | Alle Funktionen im Überblick, nach Aufgaben geordnet, mit Hinweisen zum Ausprobieren |
| [docs/deployment.md](docs/deployment.md) | Container deployen: Voraussetzungen, Konfiguration aus den Vorlagen, Start, Zertifikat, Update, Collector, Fehlersuche |
| [docs/lizenz.md](docs/lizenz.md) | Lizenz und Umfang: ein Prism Central und ein Prism Element ohne Lizenz, erlaubte Anzahl, Zusatzmodule, Ablauf |
| [docs/systemhaus.md](docs/systemhaus.md) | Systemhaus-Variante: Lizenz, Empfang für Collectors, Kunden und Collectors verwalten |
| [docs/betrieb.md](docs/betrieb.md) | Referenz: alle Variablen, Schlüssel, Reverse Proxy (nginx, Traefik, Caddy), Schlüsselwechsel, Backup, Verschlüsselung, Aufbewahrung |
| [docs/schnittstelle-ingest.md](docs/schnittstelle-ingest.md) | Protokoll `/ingest/v1`: Endpunkte, Fehler, Grenzen, Schlüsselwechsel |
| [docs/gesammelte-daten.md](docs/gesammelte-daten.md) | Was gelesen, geliefert und nie gesammelt wird; personenbezogene Daten |
| [docs/prism-central-rolle.md](docs/prism-central-rolle.md) | Benutzer und Rolle in Prism Central |
| [docs/reference-data.md](docs/reference-data.md), [docs/lifecycle-data.md](docs/lifecycle-data.md) | Referenzdaten (EOL, Grenzwerte) |
| [catalog/](catalog/) | Prüfkatalog (YAML) und Fakten-Schema ([catalog/facts-schema.md](catalog/facts-schema.md)) |
| [CHANGELOG.md](CHANGELOG.md) | Änderungen je Version |
| In der Anwendung: Hilfe | Bedienung, getrennt für Systemhaus und Kundenumgebung (zweisprachig) |

## Lizenz und Sicherheit

Nutzungshinweis: [LICENSE.md](LICENSE.md). Eine Sicherheitslücke melden: [SECURITY.md](SECURITY.md).
