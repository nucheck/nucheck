# Betrieb der Container

Deutsch · [English](en/betrieb.md)

Dies ist die **Referenz** zu Betrieb und Konfiguration der Container. Den Weg vom leeren Rechner zum laufenden Container beschreibt [deployment.md](deployment.md), die Variante für Dienstleister mit mehreren Kunden [systemhaus.md](systemhaus.md). Die Container werden gestartet, konfiguriert und gesichert wie hier beschrieben. Sie gilt für die beiden Container Health Check und Collector. Die Lizenzverwaltung hat eine eigene Anleitung.

| Container | Image | Zweck | Standard-Port |
|---|---|---|---|
| **Health Check** | `nc-core` | Auswertung, Berichte. Per Lizenz im Systemhaus-Modus | 8443 |
| **Collector** | `nc-collector` | Sammelt in einem Remote Environment und erzeugt eine verschlüsselte Datei | 8443 |

## 1. Schlüssel erzeugen (`HC_MASTER_KEY`)

Der Hauptschlüssel verschlüsselt im Health Check die gespeicherten Zugangsdaten **und alle erhobenen Daten** (Fakten, Herkunft, Abdeckung, Konflikte, Rohdaten, die Ist-Werte und betroffenen Objekte der Ergebnisse, NCC-Zustand und Herkunft eines Imports), in der Lizenzverwaltung den Signaturschlüssel. Er muss **Base64 von genau 32 Zufallsbytes** sein.

```sh
openssl rand -base64 32
```

Alternativ, wenn das Image schon vorhanden ist: `docker run --rm ghcr.io/nucheck/nc-core genkey`.

Wichtig:

- **Sicher aufbewahren** (Passwortmanager). Ohne den Schlüssel sind gespeicherte Zugangsdaten unlesbar und müssen neu eingegeben werden.
- **Nicht im selben Volume wie die Daten** ablegen und nicht ins Repository einchecken. Eine `.env`-Datei mit dem Schlüssel gehört in `.gitignore`.
- Ein zu kurzer oder anders kodierter Schlüssel verhindert den Start mit der Meldung `HC_MASTER_KEY must be base64 of exactly 32 bytes`.
- **Ein falscher Schlüssel verhindert den Start,** bevor irgendetwas geschrieben wird (`HC_MASTER_KEY passt nicht zu den gespeicherten Daten`). Beim ersten Start wird dafür ein verschlüsselter Prüfwert gespeichert.
- **Geht der Schlüssel verloren, sind auch alle Ergebnisse nicht mehr lesbar,** nicht nur die Zugangsdaten. Das Backup muss deshalb den Schlüssel enthalten (siehe Abschnitt 6).

## 2. Health Check

Start mit Compose: `docker compose -p <name> --env-file .env.<name> pull`, dann `up -d`. Die Vorlage der Variablen ist `.env.example`, den Ablauf Schritt für Schritt beschreibt [deployment.md](deployment.md). Mehrere Instanzen parallel: je eigener Projektname, `HC_PORT` und `HC_CONTAINER_NAME`.

Daten liegen im Volume `/data` (Datenbank, Rohdaten, TLS-Zertifikat). Das Dateisystem des Containers ist schreibgeschützt, es läuft als unprivilegierter Benutzer ohne zusätzliche Rechte.

| Variable | Pflicht | Standard | Wirkung |
|---|---|---|---|
| `HC_MASTER_KEY` | ja | – | Hauptschlüssel, siehe Abschnitt 1 |
| `HC_ADMIN_USER` | nein | `admin` | Name des ersten Administrators (nur beim allerersten Start, solange kein Benutzer existiert) |
| `HC_ADMIN_PASSWORD` | beim ersten Start | – | Passwort des ersten Administrators |
| `HC_MODE` | nein | Kundenmodus | `single` (Kundenumgebung) oder `msp` (Systemhaus, nur mit gültiger `HC_LICENSE`). Wird nur beim ersten Start angewendet, danach in den Einstellungen |
| `HC_MODE_LOCKED` | nein | `false` | `true`: Modus ist in der Oberfläche nicht änderbar (Kundenauslieferung) |
| `HC_ORG_NAME` | nein | – | Name der Organisation im Kundenmodus |
| `HC_LICENSE` | nein | – | Lizenzcode, schaltet den Systemhaus-Modus frei |
| `HC_INGEST_LISTEN` | nein | aus | Adresse des **zweiten Listeners** für Collector-Lieferungen, z. B. `:8444`. Er bedient **nur** `/ingest/v1/…` (keine Oberfläche, keine Cookies). Nur im Systemhaus-Modus mit Lizenz und eingeschaltetem Empfang aktiv. Siehe Abschnitt 5 |
| `HC_PUBLIC_URL` | nein | – | Startwert der öffentlichen Adresse, unter der Collectors liefern (z. B. `https://hc.example.com`). Die Einstellung in der Oberfläche hat Vorrang |
| `HC_INGEST_TRUST_PROXY` | nein | `false` | `true`: Die Client-Adresse für die Begrenzung kommt aus `X-Forwarded-For` (nur hinter einem Reverse Proxy, der den Header setzt und überschreibt) |
| `HC_ACCEPT_TERMS` | nein | `false` | `true`: Der Betreiber akzeptiert die Nutzungsbedingungen durch die Konfiguration, die Oberfläche fragt nicht danach (automatisierte Installationen). Sonst bestätigt beim ersten Anmelden ein Administrator die Nutzungsbedingungen |
| `HC_ENCRYPT_EXISTING` | nein | `false` | `true`: Beim Start werden die **bereits vorhandenen** Health Checks verschlüsselt (neue Daten sind immer verschlüsselt). Vorher ein Backup anlegen. Alternativ in den Einstellungen mit Bestätigung. Siehe Abschnitt 6 |
| `HC_SUPPORT_CONTACT` | nein | – | Kontakt, der bei Problemen mit den Referenzdaten angezeigt wird (z. B. E-Mail) |
| `HC_UPDATE_CHECK` | nein | `on` | `off`: keine Anfrage nach einer neueren Version, **fest**: der Haken in der Oberfläche ist dann gesperrt. Sonst entscheidet der Haken „Nach neuen Versionen fragen“ (Einstellungen → Über, Administrator; Standard an): einmal täglich wird die öffentliche Liste der Veröffentlichungen gefragt (ohne Angaben zur Installation), Administratoren sehen den Hinweis in der Seitenleiste |
| `HC_LISTEN` | nein | `:8080` (Image: `:8443`) | Adresse und Port im Container |
| `HC_DATA_DIR` | nein | `/data` | Datenverzeichnis im Container |
| `HC_TLS` | nein | `auto` | `auto`: HTTPS, selbstsigniertes Zertifikat beim ersten Start. `off`: reines HTTP, nur hinter einem Reverse Proxy |
| `HC_TLS_CERT` | nein | – | PEM-Zertifikat (statt selbstsigniert), Pfad im Container |
| `HC_TLS_KEY` | nein | – | PEM-Schlüssel dazu |
| `HC_SECURE_COOKIES` | nein | `true` | `false` nur für reines HTTP in der Entwicklung |
| `HC_DEV` | nein | `false` | `true`: ausführliche Logs und CORS für den Entwicklungsserver. **Nicht im Betrieb** |
| `HC_TYPST` | nein | im Image gesetzt | Pfad zu Typst für den PDF-Export |
| `HTTPS_PROXY`, `NO_PROXY` | nein | – | Ausgehender Proxy, z. B. für die EOL-Listen aus dem Nutanix-Portal |
| `HC_PORT` | nein | `8443` | Nur Compose: veröffentlichter Port auf dem Host |
| `HC_CONTAINER_NAME` | nein | `nc-core` | Nur Compose: Containername |
| `HC_IMAGE` | nein | `ghcr.io/nucheck/nc-core:latest` | Nur Compose: Image und Version (besser eine feste Version) |
| `HC_INGEST_PORT` | nein | `8445` | Nur Compose mit `docker-compose.ingest.yml`: veröffentlichter Port des Empfangs |

## 3. Collector

Der Collector liest **lesend** beim Kunden und liefert die Daten verschlüsselt an einen Health Check im Systemhaus-Modus. Ein Image, zwei Betriebsarten (`HC_COLLECTOR_MODE`):

| Betriebsart | Zweck | Zugangsdaten |
|---|---|---|
| **`once`** (Standard) | Einmalig: sammeln, Datei herunterladen, Container wegwerfen. Die Datei importiert das Systemhaus von Hand | nur im Arbeitsspeicher, nie auf der Platte |
| **`service`** | Dauerbetrieb: registriert sich beim Health Check, sammelt nach Zeitplan und liefert **automatisch** | verschlüsselt gespeichert, Schlüssel von außen |

### 3.1 Einmalig (`once`)

Der Kunde startet den Container, öffnet die Oberfläche mit dem Zugriffslink aus dem Log, trägt Prism-Central-Adresse und Zugangsdaten ein und lädt eine verschlüsselte Datei (`.ntxhc`) herunter.

`docker run --rm -p 8443:8443 -e HC_IMPORT_KEY='NTXHC-IMPORT1.…' ghcr.io/nucheck/nc-collector`

### 3.2 Dauerbetrieb (`service`)

**Voraussetzungen:** ein Health Check im Systemhaus-Modus mit eingeschaltetem Empfang (Abschnitt 5) und ein **Verbindungscode**, den das Systemhaus beim Anlegen des Collectors erzeugt.

**Schlüssel erzeugen.** Der Collector verschlüsselt Zugangsdaten und Signaturschlüssel mit einem Schlüssel, der **von außen** kommt und nie im selben Volume wie die Daten liegt. **Ohne Schlüssel startet der Dauermodus nicht.** Einen Schlüssel erzeugen:

```sh
openssl rand -base64 32          # oder: docker run --rm ghcr.io/nucheck/nc-collector genkey
```

Den Schlüssel sicher aufbewahren (Passwortmanager). Geht er verloren, müssen Verbindung und Registrierung neu eingerichtet werden. Ein **falscher** Schlüssel verhindert den Start und verändert nichts.

**Start (Compose):**

```yaml
services:
  collector:
    image: ghcr.io/nucheck/nc-collector:latest
    restart: unless-stopped
    ports: ["8443:8443"]
    environment:
      HC_COLLECTOR_MODE: service
      HC_COLLECTOR_KEY_FILE: /run/secrets/collector_key     # oder HC_COLLECTOR_KEY
      # HTTPS_PROXY: http://proxy.kunde.example:3128      # falls der Internetzugang über einen Proxy läuft
    secrets: [collector_key]
    volumes: [collector-data:/data]
    read_only: true
    security_opt: ["no-new-privileges:true"]
    cap_drop: [ALL]
secrets:
  collector_key:
    file: ./collector.key
volumes:
  collector-data:
```

**Rechte der Schlüsseldatei:** Der Container läuft als unprivilegierter Benutzer (UID 65532). Eine Compose-Secret-Datei behält die Rechte des Hosts, ein `chmod 600` für root macht sie im Container unlesbar („permission denied“, der Container startet in einer Schleife neu). Deshalb: `chown 65532:65532 collector.key && chmod 400 collector.key`.

**„TLS handshake timeout“ bei der Registrierung, obwohl `curl` auf dem Host funktioniert:** Hat die Netzwerkkarte des Docker-Hosts eine kleinere MTU als Docker (Standard 1500), zum Beispiel 1442 bei VPN oder Cloud-Netzen, gehen große TLS-Pakete verloren. `curl` im Container gelingt dann nur manchmal. Abhilfe: im Compose-File das Netz kleiner einstellen, z. B. `networks: { default: { driver_opts: { com.docker.network.driver.mtu: "1400" } } }`, und mit `docker compose down && docker compose up -d` neu anlegen. Die MTU des Hosts zeigt `ip link`.

**Einrichten (einmalig):**

1. Beim ersten Start steht im Container-Log ein **Einrichtungs-Link** (`…/?setup=…`). Darüber legt der Kunde ein lokales **Passwort** fest (mindestens 12 Zeichen), danach meldet er sich mit diesem Passwort an.
2. **Verbindungscode** des Dienstleisters einfügen. Der Collector zeigt vor dem Bestätigen, **wohin** geliefert wird (Adresse, Name der Organisation, Schlüssel-Kennung). Der Code gilt einmal und läuft nach 7 Tagen ab. Alternativ die Einzelwerte oder die Umgebungsvariablen unten.
3. **Verbindung zum Prism Central** eintragen (Benutzer mit Leserechten) und prüfen. Die erste Lieferung startet sofort.
4. **Zeitplan** prüfen: Standard vierteljährlich, einstellbar von wöchentlich bis jährlich, mit Wochentag, Uhrzeit und Zeitzone. Jede Lieferung startet zusätzlich um 0 bis 30 Minuten zufällig später.

**Seite „Datenverarbeitung“:** Der Collector hat eine eigene Unterseite (`/privacy`, verlinkt in der Kopfzeile, am Seitenende und bei Registrierung und Verbindung). Sie erklärt dem Kunden, was gelesen, was gesendet und was nie gesendet wird, wohin geliefert wird (Name und Adresse des Empfängers, sobald registriert), wie er pausieren, abmelden und Zugriff entziehen kann und wie lange der Dienstleister Daten behält. Sie braucht keine Anmeldung und steht in beiden Betriebsarten zur Verfügung. Rechtliche Angaben (Verantwortlicher, Auftragsverarbeitung) enthält sie bewusst nicht: Die gehören in die Vereinbarung zwischen Kunde und Dienstleister.

**Was der Kunde sieht und tun kann:** Status, letzte Lieferungen mit Inhaltsverzeichnis (Bereiche, Cluster, Größe, **keine Passwörter**; ab mehr als 5 Lieferungen zeigt die Liste die letzten 3, die älteren lassen sich aufklappen), „Jetzt senden“, die Verbindung bearbeiten oder löschen, **Pausieren** (mit dem Hinweis, dass der Dienstleister dann keine Daten erhält und der Health Check nicht ausgewertet wird) und **Abmelden**. Der Dienstleister erfährt Pause und Abmeldung mit dem nächsten Lebenszeichen. Die installierte Version steht in der Fußzeile: im Dauerbetrieb auch vor der Anmeldung, im einmaligen Modus, sobald der Zugangslink geöffnet ist.

**Verhalten bei Problemen:** Fehlgeschlagene Lieferungen werden mit wachsender Pause (1 Minute bis 6 Stunden) wiederholt. Solange die Zentrale nicht erreichbar ist (oder ihre Lizenz abgelaufen ist), bleiben die letzten 4 Lieferungen (höchstens 256 MiB) im Puffer und gehen danach automatisch nach. Ist der Collector gesperrt oder die Registrierung unbekannt, hört er auf und zeigt einen Hinweis. Verlangt die Zentrale eine neuere Version, zeigt er „Update nötig“; aktualisiert wird mit `docker pull`, ein Selbst-Update gibt es nicht.

**Sicherheit:** Der Collector baut nur Verbindungen **nach außen** auf. Jede Lieferung ist signiert und Ende-zu-Ende für die Zentrale verschlüsselt, Quittungen und Richtlinien der Zentrale werden geprüft. Zugangsdaten und Schlüssel erscheinen in keinem Log.

### 3.3 Variablen

| Variable | Pflicht | Standard | Wirkung |
|---|---|---|---|
| `HC_COLLECTOR_MODE` | nein | `once` | `once` (Einmal-Sammlung) oder `service` (Dauerbetrieb) |
| `HC_ACCEPT_TERMS` | nein | `false` | `true`: Der Betreiber akzeptiert die Nutzungsbedingungen durch die Konfiguration, die Oberfläche fragt nicht danach. Sonst fragt der Collector einmal je Browser |
| `HC_UPDATE_CHECK` | nein | `on` | Nur Dauerbetrieb ohne Registrierung: einmal täglich die öffentliche Liste der Veröffentlichungen nach einer neueren Version fragen (ohne Angaben zum Collector). Mit Registrierung kommt der Hinweis von der Zentrale und es wird niemand sonst gefragt. `off` schaltet Anfrage und Hinweis fest ab; sonst entscheidet der Haken „Nach neuen Versionen fragen“ auf der Startseite des Collectors (Standard an) |
| `HC_COLLECTOR_KEY` | im Dauerbetrieb | – | Schlüssel für gespeicherte Zugangsdaten, Base64 von genau 32 Bytes (`openssl rand -base64 32`) |
| `HC_COLLECTOR_KEY_FILE` | alternativ | – | Datei mit diesem Schlüssel (Docker-Secret). Hat `HC_COLLECTOR_KEY` keinen Wert, wird die Datei gelesen |
| `HC_CONNECTION_CODE` | nein | – | Verbindungscode für eine automatische Registrierung beim ersten Start (Rollout ohne Oberfläche) |
| `HC_TARGET_URL` | nein | – | Alternative zum Code: Adresse der Zentrale (zusammen mit den drei folgenden) |
| `HC_TARGET_TOKEN` | nein | – | Registrierungs-Token der Zentrale |
| `HC_TARGET_IMPORT_KEY` | nein | – | Import-Schlüssel der Zentrale (`NTXHC-IMPORT1.…`) |
| `HC_TARGET_RECEIPT_KEY` | nein | – | Quittungsschlüssel der Zentrale (Base64) |
| `HC_TARGET_CA` | nein | – | Optional: PEM der Zertifizierungsstelle der Zentrale (interne CA) |
| `HC_IMPORT_KEY` | nein | – | Nur `once`: Import-Schlüssel des Dienstleisters (`NTXHC-IMPORT1.…`). Leer: in der Oberfläche eingeben |
| `HC_ACCESS_TOKEN` | nein | zufällig bei jedem Start | Nur `once`: Zugriffstoken für die Oberfläche |
| `HC_PASSWORD` | nur Kommandozeile | – | Passwort für `hccollector collect` (statt Eingabe in der Oberfläche) |
| `HC_LISTEN` | nein | `:8443` | Adresse und Port der Oberfläche im Container |
| `HC_DATA_DIR` | nein | `/data` | Datenverzeichnis (im Dauerbetrieb als Volume mounten) |
| `HC_TLS` | nein | `auto` | `auto` (selbstsigniertes Zertifikat) oder `off` (hinter einem Reverse Proxy) |
| `HC_TLS_CERT` | nein | – | PEM-Zertifikat |
| `HC_TLS_KEY` | nein | – | PEM-Schlüssel |
| `HC_PUBLIC_URL` | nein | – | Nur für den Link im Log (z. B. `https://collector.example.com`) |
| `HC_PUBLIC_PORT` | nein | `HC_PORT` | Nur für den Link im Log |
| `HTTPS_PROXY`, `NO_PROXY` | nein | – | Ausgehender Proxy für die Verbindung zur Zentrale |
| `HC_PORT` | nein | `8443` | Nur Compose: veröffentlichter Port |
| `HC_CONTAINER_NAME` | nein | `nc-collector` | Nur Compose: Containername |
| `HC_IMAGE` | nein | `ghcr.io/nucheck/nc-collector:latest` | Nur Compose: Image und Version (besser eine feste Version) |

## 4. Entwickler-Werkzeuge

| Variable | Wirkung |
|---|---|
| `HC_LOGO` | Logo-Datei für `hcreport` (Berichte auf der Kommandozeile) |

## 5. Empfang für Collectors und Reverse Proxy

Der Health Check im **Systemhaus-Modus** kann Lieferungen von Dauer-Collectors empfangen. Dafür gibt es einen **zweiten Listener**, der ausschließlich `/ingest/v1/…` bedient. Die Benutzeroberfläche ist dort nicht erreichbar.

1. Den zweiten Listener einschalten und seinen Port veröffentlichen. Mit Compose genügt die Zusatzdatei: `docker compose -p <name> --env-file .env.<name> -f docker-compose.yml -f docker-compose.ingest.yml up -d`. Sie setzt `HC_INGEST_LISTEN=:8444` und veröffentlicht den Port als `HC_INGEST_PORT` (Standard `8445`) auf dem Host. Ohne Compose: `HC_INGEST_LISTEN` setzen und den Port selbst veröffentlichen.
2. In der Oberfläche unter *Einstellungen → Schnittstelle für Collectors* die **öffentliche Adresse** eintragen (oder `HC_PUBLIC_URL` setzen) und den Empfang einschalten. Er läuft nur mit gültiger Systemhaus-Lizenz. Endet die Lizenz, antwortet der Empfang mit `503`, die Collectors puffern und liefern nach der Erneuerung automatisch nach.
3. Beim Kunden unter *Collectors* einen neuen Collector anlegen. Der **Verbindungscode** wird einmal angezeigt (Standard: 7 Tage gültig, einmal verwendbar). Der Kunde trägt ihn im Collector ein.

Die Domain ist **nicht fest eingebaut**: Jedes Systemhaus trägt seine eigene Adresse ein. Der Pfad ist immer `/ingest/v1/`.

### Nur den Ingest-Pfad öffentlich machen

Die Oberfläche (Port `HC_LISTEN`) gehört **nicht** ins offene Internet: nur intern, per VPN (z. B. Netbird) oder mit IP-Filter. Öffentlich wird nur der Pfad `/ingest/v1/` auf den Ingest-Port weitergeleitet.

nginx (Zertifikate und TLS am Proxy, Container mit `HC_TLS=off`):

```nginx
server {
    listen 443 ssl;
    server_name hc.example.com;
    # ssl_certificate / ssl_certificate_key …

    # öffentlich: nur der Empfang für Collectors
    location /ingest/v1/ {
        client_max_body_size 64m;                 # wie das Limit je Lieferung
        proxy_request_buffering off;              # Lieferungen nicht erst im Proxy zwischenspeichern
        proxy_set_header X-Forwarded-For $remote_addr;   # überschreiben, nicht anhängen
        proxy_pass http://healthcheck:8444;
    }

    # alles andere: nicht öffentlich
    location / { return 404; }
}
```

Dazu am Health Check `HC_INGEST_TRUST_PROXY=true`, damit die Begrenzung die Adresse des Clients sieht und nicht die des Proxys. **Das nur hinter einem Proxy setzen, der `X-Forwarded-For` überschreibt**, sonst kann ein Angreifer die Begrenzung umgehen.

**Backend mit oder ohne TLS:** Läuft der Container mit `HC_TLS=auto` (Standard), spricht auch der Ingest-Port TLS mit einem selbstsignierten Zertifikat. Dann muss der Proxy dem Backend per `https://` begegnen und das Zertifikat **nicht prüfen** (die Verbindung bleibt auf dem Host oder im Docker-Netz). Mit `HC_TLS=off` spricht der Ingest-Port Klartext (`http://`). Zum Collector hin gilt immer das öffentliche Zertifikat des Proxys.

Traefik (Docker-Labels am Health-Check-Container; Zertifikat über den vorhandenen Resolver, hier `letsencrypt`):

```yaml
services:
  healthcheck:
    labels:
      traefik.enable: "true"
      traefik.docker.network: traefik-public
      traefik.http.routers.hc-ingest.rule: "Host(`hc.example.com`) && PathPrefix(`/ingest/v1/`)"
      traefik.http.routers.hc-ingest.entrypoints: websecure
      traefik.http.routers.hc-ingest.tls.certresolver: letsencrypt
      traefik.http.services.hc-ingest.loadbalancer.server.port: "8444"
      traefik.http.services.hc-ingest.loadbalancer.server.scheme: https
      traefik.http.services.hc-ingest.loadbalancer.serversTransport: hc-insecure@file
```

Dazu in der dynamischen Traefik-Konfiguration (Datei) ein Transport für das selbstsignierte Backend-Zertifikat:

```yaml
http:
  serversTransports:
    hc-insecure:
      insecureSkipVerify: true
```

Es gibt bewusst **keine** Middleware für Weiterleitungen oder Umschreiben von Pfaden, und die Oberfläche (Port 8443) bekommt **keine** Route. Prüfen: `curl -i -X POST https://hc.example.com/ingest/v1/ping` muss `401` liefern, `https://hc.example.com/` muss `404` liefern.

Caddy:

```caddyfile
hc.example.com {
    handle /ingest/v1/* {
        reverse_proxy https://healthcheck:8444 {
            transport http { tls_insecure_skip_verify }
        }
    }
    handle { respond 404 }
}
```

Größenlimit: Eine Lieferung kann bis 64 MiB groß sein. Proxys mit niedrigerem Limit (nginx Standard 1 MB) lehnen sie mit `413` ab, der Collector zeigt dann „zu groß“. Bei Traefik und Caddy gibt es standardmäßig kein Limit.

Die Oberfläche läuft auf einem zweiten Server-Block oder einem anderen Host, der nur intern erreichbar ist. Mit Netbird oder einem anderen VPN genügt es, den Oberflächen-Port nur im VPN zu veröffentlichen und den Ingest-Pfad über den öffentlichen Proxy.

### Schutz der Schnittstelle

- Jede Lieferung ist vom Collector **signiert** und **Ende-zu-Ende verschlüsselt**; ein Proxy sieht nur Chiffretext. Quittungen sind signiert.
- Größenlimit 64 MiB je Lieferung, höchstens 3 Lieferungen pro Stunde und Collector, Begrenzung falscher Anfragen je Adresse.
- Fehlgeschlagene Anmeldungen sehen für den Aufrufer immer gleich aus (unbekannter Collector und falsche Signatur sind nicht unterscheidbar).
- Eingehende Dateien liegen bis zur Verarbeitung im Verzeichnis `spool` unter `/data`, danach werden sie gelöscht. Angehaltene Lieferungen (ein Cluster gehört schon zu einem anderen Kunden) werden nie automatisch zugeordnet und nach 30 Tagen verworfen.

### Schlüsselwechsel der Zentrale

Die Zentrale hat zwei Schlüssel, die Collectors kennen: den **Quittungsschlüssel** (Signatur der Antworten) und den **Import-Schlüssel** (Verschlüsselung der Dateien). Beide stehen im Verbindungscode. Sie werden gemeinsam gewechselt, in der Oberfläche unter *Einstellungen → Schnittstelle für Collectors → Schlüssel und Kapazität*.

**Wie ein Collector den Wechsel mitbekommt:** Die Zentrale kann nichts auf einen Collector schieben, er baut nur Verbindungen nach außen auf. Er schickt aber mindestens täglich ein **Lebenszeichen**. Die Antwort darauf enthält nach einem Wechsel die neuen Schlüssel, **signiert mit dem alten Quittungsschlüssel**: Der Collector prüft das mit dem Schlüssel, den er schon hat, und übernimmt dann die neuen. Ein Dritter kann keine eigenen Schlüssel unterschieben. Beim Kunden ist nichts zu tun.

**Normaler Wechsel („Schlüssel wechseln“):**
- Die **alten Schlüssel bleiben 90 Tage gültig**, damit auch ein Collector, der gerade offline war, nicht abgehängt wird. In dieser Zeit sind Dateien für den alten Import-Schlüssel noch lesbar.
- Die Oberfläche zeigt je Collector, ob er die **aktuellen Schlüssel** nutzt („Schlüssel aktuell“), den Wechsel noch **nicht übernommen** hat („Schlüssel noch alt“, spätestens nach einem Tag), **veraltete** Schlüssel nutzt („Schlüssel veraltet“) oder noch nichts gemeldet hat („unbekannt“, zum Beispiel ein älterer Collector). Der Collector meldet dazu nur die **Kennungen** seiner Schlüssel, nie die Schlüssel.
- Ein zweiter normaler Wechsel ist erst nach der Übergangszeit möglich.

**Übergangszeit jetzt beenden:** Sobald alle aktiven Collectors „aktuell“ zeigen, können die alten Schlüssel sofort verworfen werden. Zeigen noch Collectors „noch alt“ oder „unbekannt“, nennt die Oberfläche die Zahl und verlangt eine Bestätigung: Diese Collectors brauchen danach einen neuen Verbindungscode.

**Wechsel sofort erzwingen** (Schlüssel möglicherweise offengelegt):
- Neue Schlüssel gelten sofort, die alten sofort nicht mehr, auch während eines laufenden Wechsels. Es gibt **keine Übergangszeit und keine Ankündigung**: eine Ankündigung, die mit einem möglicherweise offengelegten Schlüssel signiert ist, ließe sich fälschen.
- **Jeder Collector braucht danach einen neuen Verbindungscode.** Bis dahin liefert er nichts, gesammelte Lieferungen bleiben dort gespeichert. Er zeigt: „Die Antworten der Zentrale sind nicht mit dem bekannten Schlüssel signiert“ mit dem Hinweis, einen neuen Code anzufordern (er hört nicht auf zu versuchen, denn er kann eine Schlüsselrotation nicht von einer Fälschung unterscheiden).
- Neuer Code: einen neuen Collector anlegen und im Collector unter „Registrierung“ einlesen, den alten Collector in der Zentrale löschen.

**Sonst:**
- Ein Collector, der länger als 90 Tage nichts von der Zentrale hört, kennt den neuen Schlüssel nicht mehr und braucht einen neuen Verbindungscode.
- Verbindungscodes, die vor dem Wechsel erzeugt wurden, funktionieren weiter: Die Antwort auf die Registrierung enthält die Ankündigung (nicht beim erzwungenen Wechsel).
- Ohne registrierte Collectors wird der Import-Schlüssel sofort ersetzt (Collector-Dateien aus dem Einmal-Modus für den alten Schlüssel lassen sich dann nicht mehr importieren).

### Collectors löschen

Ein Collector, der **wartet** (Code nie benutzt), **gesperrt** oder **vom Kunden abgemeldet** ist, lässt sich auf der Kundenseite löschen. Ein aktiver Collector muss erst gesperrt werden (Schutz vor Versehen). Gelöscht werden der Collector, seine Lieferungs-Einträge und noch nicht verarbeitete Dateien im Spool. **Health Checks, die aus seinen Lieferungen entstanden sind, bleiben** (sie gehören zur Umgebung). Ein gelöschter Collector ist der Zentrale unbekannt; sein Verbindungscode ist wertlos.

## 6. Datensicherung und Updates

- **Sichern:** das Volume `/data` (z. B. `docker run --rm -v <volume>:/data -v $PWD:/backup busybox tar czf /backup/hc-data.tgz -C /data .`) **und getrennt davon** den Hauptschlüssel. Ohne den Schlüssel ist das Backup wertlos, weil Zugangsdaten und Ergebnisse verschlüsselt sind.
- **Aktualisieren:** neues Image holen und den Container neu erstellen (`docker compose pull && docker compose up -d`). Die Datenbank wird beim Start migriert. Vorher sichern.
- **Update-Hinweis:** Der Health Check fragt einmal täglich die öffentliche Liste der Veröffentlichungen nach der neuesten Version und zeigt Administratoren „Update verfügbar“ mit Link auf die Release-Seite (Einstellungen → Über zeigt Version, Zeitpunkt und „Jetzt prüfen“). Es wird nichts automatisch aktualisiert. Ohne Internetzugang bleibt der Hinweis still (kein Banner, nur Anzeige unter Einstellungen → Über). Abschalten mit dem Haken „Nach neuen Versionen fragen“ (Einstellungen → Über, Administrator) oder fest mit `HC_UPDATE_CHECK=off`. Collector und Zentrale sollten dieselbe Versionsnummer haben: Die Zentrale meldet ihre Version als neueste an die Collectors, die Collector-Liste zeigt „Update verfügbar“ bei älteren Collectors.
- **Gesundheitsprüfung:** `/healthz` (im Image als `HEALTHCHECK` eingerichtet).

### Aufbewahrung und Löschen

- **Rohdaten** (das Archiv der API-Antworten eines Health Checks) werden nach **12 Monaten** automatisch gelöscht, gerechnet ab dem Start des Health Checks. Die Prüfung läuft stündlich. **Fakten, Ergebnisse, Score und Bericht bleiben** dauerhaft.
- Die Frist ist **je Kunde** einstellbar (Kundenseite → Bearbeiten, in Tagen; leer = 12 Monate, `0` = unbegrenzt). Im Kundenmodus gilt sie für die Organisation.
- **Löschen auf Wunsch:** Wird ein **Kunde** gelöscht, entfernt die Anwendung alle seine Health Checks einschließlich der Rohdaten auf der Platte, seine Collectors und alle Lieferungen, die noch im Spool liegen. Dasselbe gilt für eine **Umgebung** und ihre Health Checks. Ein laufender Health Check verhindert das Löschen (Meldung, später erneut versuchen). Das Audit-Protokoll behält nur den Vermerk mit Anzahl, keine Inhalte.
- Angenommene Lieferungen liegen nur bis zur Verarbeitung im Spool. Danach sind Fakten und Rohdaten verschlüsselt im Health Check gespeichert. Angehaltene Lieferungen werden nach 30 Tagen verworfen.
- Backups enthalten gelöschte Daten weiter, bis sie selbst gelöscht werden. Das betrifft auch Lösch-Wünsche von Kunden.

### Verschlüsselung der vorhandenen Daten (Update auf eine Version mit Verschlüsselung)

Ab dieser Version werden neu erhobene Daten **immer verschlüsselt** abgelegt. Health Checks aus älteren Versionen bleiben zunächst lesbar im Klartext und werden erst nach Bestätigung umgewandelt:

1. **Backup anlegen** (Volume `/data` und Hauptschlüssel, siehe oben).
2. Umwandlung starten: entweder `HC_ENCRYPT_EXISTING=true` setzen (Umwandlung beim Start, im Log sichtbar) oder in den Einstellungen bestätigen, dass ein Backup vorhanden ist.
3. Die Umwandlung läuft **je Health Check einzeln und lässt sich jederzeit abbrechen**: Jeder Health Check ist danach entweder vollständig im alten oder vollständig im neuen Format. Vor dem Ersetzen wird jeder neue Wert zurückgelesen und mit dem Original verglichen, bei einem Fehler bleibt das Original unverändert, und die übrigen werden trotzdem umgewandelt. Ein Neustart setzt dort fort, wo es aufgehört hat. Health Checks, die gerade erhoben werden, werden übersprungen.
4. Bis zur Umwandlung steht beim Start eine Warnung im Log, wie viele Health Checks noch im Klartext liegen.

**Nicht verschlüsselt** bleiben Verwaltungsdaten, die Listen, Suche, Sortierung und Eindeutigkeit lesbar brauchen: die **Namen von Kunden, Umgebungen und Clustern** in der Verwaltung, Titel, Zusammenfassung und Notizen eines Health Checks, das Änderungsprotokoll sowie Status, Schweregrad und Kategorie je Ergebnis (für Filter und Verläufe). Wer auch diese Daten auf der Platte schützen will, verschlüsselt das **Volume oder den Datenträger des Hosts** (z. B. LUKS, BitLocker, verschlüsselte Datenträger der Virtualisierung). Das ergänzt die Verschlüsselung der Anwendung und ersetzt sie nicht.
