# Container deployen

Deutsch · [English](en/deployment.md)

Diese Anleitung führt Schritt für Schritt vom leeren Rechner zum laufenden Container. Sie nutzt die veröffentlichten Images und die Vorlagen für die Konfiguration. Alle Variablen stehen in [betrieb.md](betrieb.md), die Variante für Dienstleister mit mehreren Kunden in [systemhaus.md](systemhaus.md).

## 1. Voraussetzungen

- Ein Rechner mit **Docker und Docker Compose v2**, der `ghcr.io` erreicht (bei einem Proxy `HTTPS_PROXY` setzen).
- Für den Health Check: Zugriff auf das Prism Central der Umgebung (Port 9440) und ein Benutzer mit Leserechten, siehe [prism-central-rolle.md](prism-central-rolle.md).
- Die Dateien `docker-compose.yml`, `.env.example` (Health Check) und `docker-compose.collector.yml`, `.env.collector.example` (Collector) von GitHub (Projekt `nucheck`).

| Container | Image | Zweck | Port |
|---|---|---|---|
| **Health Check** | `ghcr.io/nucheck/nc-core` | Auswertung, Berichte, Oberfläche | 8443 |
| **Collector** | `ghcr.io/nucheck/nc-collector` | Sammelt in einem Remote Environment und erzeugt eine verschlüsselte Datei | 8443 |

## 2. Schnellster Weg (ohne Lizenz)

Für den Einstieg genügt ein Container mit der Datei `docker-compose.community.yml`. Sie enthält nur das Nötige: ein Container, ein Volume, keine weiteren Einstellungen. Ohne Lizenz sind ein Prism Central und ein Prism Element enthalten.

```sh
mkdir nucheck && cd nucheck
curl -fsSLO https://raw.githubusercontent.com/nucheck/nucheck/main/docker-compose.community.yml
printf 'HC_MASTER_KEY=%s\nHC_ADMIN_PASSWORD=%s\n' "$(openssl rand -base64 32)" "$(openssl rand -base64 18)" > .env
chmod 600 .env
docker compose -f docker-compose.community.yml up -d
```

Danach `https://localhost:8443` öffnen (das Zertifikat ist beim ersten Start selbstsigniert) und mit dem Benutzer `admin` anmelden. Das Passwort steht in der Datei `.env` (`grep HC_ADMIN_PASSWORD .env`). Der Hauptschlüssel `HC_MASTER_KEY` in derselben Datei gehört zusätzlich in den Passwortmanager: Ohne ihn sind alle gespeicherten Daten unlesbar.

Zertifikat, Reverse Proxy, mehrere Instanzen und die Systemhaus-Variante behandelt der Rest dieser Anleitung.

## 3. Health Check

### 3.1 Vorbereiten

Die Vorlage kopieren und ausfüllen. Pflicht sind der Hauptschlüssel `HC_MASTER_KEY` und das Passwort `HC_ADMIN_PASSWORD` des ersten Administrators (zusammen mit `HC_ADMIN_USER`).

```sh
cp .env.example .env.prod
chmod 600 .env.prod
openssl rand -base64 32      # Ausgabe als HC_MASTER_KEY in .env.prod eintragen
```

Den Hauptschlüssel zusätzlich im Passwortmanager ablegen. **Ohne ihn sind alle gespeicherten Daten unlesbar**, auch Backups. Die Datei `.env.prod` gehört nie in ein Repository.

### 3.2 Starten und anmelden

```sh
docker compose -p prod --env-file .env.prod pull
docker compose -p prod --env-file .env.prod up -d
docker compose -p prod logs -f
```

Danach `https://<host>:8443` öffnen (Port einstellbar mit `HC_PORT`). Beim ersten Start ist das Zertifikat selbstsigniert, der Browser warnt davor. Mit dem Benutzer und dem Passwort aus `.env.prod` anmelden, dann in der Oberfläche die Verbindung zum Prism Central anlegen und den ersten Health Check starten. Die Bedienung erklärt die Hilfe in der Anwendung.

Mehrere Instanzen auf einem Host: je eigener Projektname (`-p`), eigene `.env`-Datei mit anderem `HC_PORT` und anderem `HC_CONTAINER_NAME`.

### 3.3 Eigenes Zertifikat oder Reverse Proxy

Mit einem **eigenen Zertifikat**: Dateien in einen Ordner `certs` legen, in `docker-compose.override.yml` (neben `docker-compose.yml`) einbinden und in `.env.prod` die Pfade `HC_TLS_CERT` und `HC_TLS_KEY` setzen (`/certs/fullchain.pem`, `/certs/privkey.pem`).

```yaml
services:
  healthcheck:
    volumes:
      - ./certs:/certs:ro
```

Der Container läuft als unprivilegierter Benutzer (UID 65532). Die Schlüsseldatei muss für ihn lesbar sein: `chown 65532:65532 certs/privkey.pem && chmod 400 certs/privkey.pem`.

Hinter einem **Reverse Proxy** (nginx, Traefik, Caddy) mit `HC_TLS=off` arbeiten, das Zertifikat liegt dann am Proxy. Beispiele stehen in [betrieb.md](betrieb.md), Abschnitt 5.

### 3.4 Update und Datensicherung

Für den Betrieb eine feste Version statt `latest` wählen: `HC_IMAGE=ghcr.io/nucheck/nc-core:<Version>` in `.env.prod`. Ein Update ist ein neuer Abruf und ein Neustart, die Daten bleiben im Volume:

```sh
docker compose -p prod --env-file .env.prod pull
docker compose -p prod --env-file .env.prod up -d
```

Die Daten liegen im Volume `<Projektname>_hc-data` (hier `prod_hc-data`). Gesichert werden das Volume **und, getrennt davon,** der Hauptschlüssel. Einzelheiten zu Backup, Aufbewahrung und Verschlüsselung stehen in [betrieb.md](betrieb.md), Abschnitt 6.

## 4. Collector

Der Collector läuft beim Kunden, liest nur und liefert verschlüsselt an einen Health Check im Systemhaus-Modus. Er baut nur Verbindungen nach außen auf, beim Kunden muss nichts von außen erreichbar sein.

### 4.1 Einmalig

Der Dienstleister gibt dem Kunden einen **Import-Schlüssel** (`NTXHC-IMPORT1.…`). Der Kunde startet den Container, öffnet den Link aus dem Log, trägt Prism-Central-Adresse und Zugangsdaten ein, lädt die verschlüsselte Datei herunter und schickt sie dem Dienstleister. Danach wird der Container verworfen, die Zugangsdaten waren nur im Arbeitsspeicher.

```sh
docker run --rm -p 8443:8443 -e HC_IMPORT_KEY='NTXHC-IMPORT1.…' ghcr.io/nucheck/nc-collector
```

Der Link mit dem Zugriffstoken steht im Log des Containers. Alternativ mit Compose: `docker compose -f docker-compose.collector.yml up`.

### 4.2 Dauerbetrieb

Der Collector sammelt nach Zeitplan (Standard vierteljährlich) und liefert selbstständig. Er braucht einen **Verbindungscode** des Dienstleisters und einen **Schlüssel**, der von außen kommt und nicht im Daten-Volume liegt.

```sh
cp .env.collector.example .env
chmod 600 .env
openssl rand -base64 32      # als HC_COLLECTOR_KEY in .env eintragen, auch im Passwortmanager ablegen
# in .env: HC_COLLECTOR_MODE=service
docker compose -f docker-compose.collector.yml pull
docker compose -f docker-compose.collector.yml up -d
docker compose -f docker-compose.collector.yml logs      # Einrichtungs-Link (…/?setup=…)
```

1. Den **Einrichtungs-Link** aus dem Log öffnen und ein lokales Passwort festlegen (mindestens 12 Zeichen).
2. Den **Verbindungscode** des Dienstleisters einfügen. Er gilt einmal und läuft nach 7 Tagen ab.
3. Die **Verbindung zum Prism Central** eintragen (Benutzer mit Leserechten). Die erste Lieferung startet sofort.

Sicherer als der Schlüssel in `.env` ist ein Docker-Secret mit `HC_COLLECTOR_KEY_FILE`, Beispiel und Rechte der Schlüsseldatei stehen in [betrieb-collector.md](betrieb-collector.md), Abschnitt 3. Der Kunde sieht auf der Seite „Datenverarbeitung“ des Collectors, was gelesen und gesendet wird, und kann den Versand pausieren oder sich abmelden.

## 5. Fehlersuche

| Symptom | Ursache und Abhilfe |
|---|---|
| `pull access denied` oder Zeitüberschreitung beim Abruf | `ghcr.io` ist nicht erreichbar. Bei einem Proxy `HTTPS_PROXY` für Docker setzen (siehe Abschnitt 1) und Namen und Version des Images prüfen |
| `HC_MASTER_KEY must be base64 of exactly 32 bytes` | Der Schlüssel ist zu kurz oder anders kodiert. Mit `openssl rand -base64 32` erzeugen |
| `HC_MASTER_KEY passt nicht zu den gespeicherten Daten` | Falscher Schlüssel für das vorhandene Volume. Der Container ändert nichts, den richtigen Schlüssel eintragen |
| Der Browser warnt vor dem Zertifikat | Normal bei `HC_TLS=auto` (selbstsigniert). Eigenes Zertifikat (Abschnitt 3.3) oder Reverse Proxy verwenden |
| Neustart-Schleife mit „permission denied“ bei Schlüssel- oder Zertifikatsdatei | Der Container läuft als UID 65532: `chown 65532:65532 <Datei> && chmod 400 <Datei>` |
| „TLS handshake timeout“ bei der Registrierung des Collectors | Die MTU des Docker-Hosts ist kleiner als 1500. Abhilfe in [betrieb-collector.md](betrieb-collector.md), Abschnitt 3 |
