# Betrieb des Collectors

Deutsch · [English](en/betrieb-collector.md)

Dies ist die **Referenz** zu Betrieb und Konfiguration des **Collectors** (Image `nc-collector`). Der **Health Check** hat ein eigenes Dokument: [betrieb.md](betrieb.md). Den Weg vom leeren Rechner zum laufenden Collector beschreibt [deployment.md](deployment.md), Abschnitt 4.

## 1. Betriebsarten

Der Collector liest **lesend** beim Kunden und liefert die Daten verschlüsselt an einen Health Check im Systemhaus-Modus. Ein Image, zwei Betriebsarten (`HC_COLLECTOR_MODE`):

| Betriebsart | Zweck | Zugangsdaten |
|---|---|---|
| **`once`** (Standard) | Einmalig: sammeln, Datei herunterladen, Container wegwerfen. Die Datei importiert das Systemhaus von Hand | nur im Arbeitsspeicher, nie auf der Platte |
| **`service`** | Dauerbetrieb: registriert sich beim Health Check, sammelt nach Zeitplan und liefert **automatisch** | verschlüsselt gespeichert, Schlüssel von außen |

## 2. Einmalig (`once`)

Der Kunde startet den Container, öffnet die Oberfläche mit dem Zugriffslink aus dem Log, trägt Prism-Central-Adresse und Zugangsdaten ein und lädt eine verschlüsselte Datei (`.ntxhc`) herunter.

`docker run --rm -p 8443:8443 -e HC_IMPORT_KEY='NTXHC-IMPORT1.…' ghcr.io/nucheck/nc-collector`

## 3. Dauerbetrieb (`service`)

**Voraussetzungen:** ein Health Check im Systemhaus-Modus mit eingeschaltetem Empfang ([Betrieb des Health Checks](betrieb.md), Abschnitt 5) und ein **Verbindungscode**, den das Systemhaus beim Anlegen des Collectors erzeugt.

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

**Was der Kunde sieht und tun kann:** Status, letzte Lieferungen mit Inhaltsverzeichnis (Bereiche, Cluster, Größe; die Kurzzeile zählt Prism Central, Prism Element, Files und Objects, etwa „1× Prism Central, 3× Prism Element, 1× Files, 1× Objects“, **keine Passwörter**; ab mehr als 5 Lieferungen zeigt die Liste die letzten 3, die älteren lassen sich aufklappen), „Jetzt senden“, die Verbindung bearbeiten oder löschen, **Pausieren** (mit dem Hinweis, dass der Dienstleister dann keine Daten erhält und der Health Check nicht ausgewertet wird) und **Abmelden**. Der Dienstleister erfährt Pause und Abmeldung mit dem nächsten Lebenszeichen. Die installierte Version steht in der Fußzeile: im Dauerbetrieb auch vor der Anmeldung, im einmaligen Modus, sobald der Zugangslink geöffnet ist.

**Verhalten bei Problemen:** Fehlgeschlagene Lieferungen werden mit wachsender Pause (1 Minute bis 6 Stunden) wiederholt. Solange die Zentrale nicht erreichbar ist (oder ihre Lizenz abgelaufen ist), bleiben die letzten 4 Lieferungen (höchstens 256 MiB) im Puffer und gehen danach automatisch nach. Ist der Collector gesperrt oder die Registrierung unbekannt, hört er auf und zeigt einen Hinweis. Verlangt die Zentrale eine neuere Version, zeigt er „Update nötig“; eine neuere veröffentlichte Version meldet er selbst als Popup nach der Anmeldung (Fußzeile „Nach Updates prüfen“); aktualisiert wird mit `docker pull`, ein Selbst-Update gibt es nicht.

**Sicherheit:** Der Collector baut nur Verbindungen **nach außen** auf. Jede Lieferung ist signiert und Ende-zu-Ende für die Zentrale verschlüsselt, Quittungen und Richtlinien der Zentrale werden geprüft. Zugangsdaten und Schlüssel erscheinen in keinem Log.

**Aktualisieren:** Ein Collector aktualisiert sich nicht selbst. Eine neuere Zentrale nimmt auch Lieferungen älterer Collector-Versionen an, ausgewertet wird, was diese liefern. Was erst eine neuere Version sammelt (zum Beispiel Nutanix Files, der Backup-Nachweis je VM oder die Verlaufsdiagramme), fehlt dann in den Ergebnissen: Die Prüfungen dazu stehen als „nicht prüfbar“ mit dem Hinweis „Vom Collector nicht geliefert“ (mit den Versionen), und der Health Check der Lieferung zeigt einen Hinweis, was der ältere Collector noch nicht liefert. Empfohlen ist deshalb, den Collector automatisch aktuell zu halten: das Image mit `:latest` verwenden (wie im Beispiel oben) und regelmäßig ein neues Image ziehen, außerhalb der Sammelzeit des Zeitplans, zum Beispiel wöchentlich per Cron auf dem Docker-Host:

```sh
cd /pfad/zum/collector && docker compose pull && docker compose up -d
```

Alternativ aktualisiert ein Werkzeug für automatische Container-Updates (zum Beispiel Watchtower) das Image von selbst. Zugangsdaten, Registrierung und Zeitplan liegen im Volume und bleiben erhalten. Die Version des Collectors steht in der Fußzeile seiner Oberfläche, eine neuere veröffentlichte Version meldet er nach der Anmeldung als Popup (Fußzeile „Nach Updates prüfen“). In der Zentrale zeigt die Versionsübersicht die Version jedes Collectors, aufgeschlüsselt nach Kunden.

## 4. Variablen

| Variable | Gilt für | Pflicht | Standard | Wirkung |
|---|---|---|---|---|
| `HC_COLLECTOR_MODE` | Collector | nein | `once` | `once` (Einmal-Sammlung) oder `service` (Dauerbetrieb) |
| `HC_ACCEPT_TERMS` | Collector | nein | `false` | `true`: Der Betreiber akzeptiert die Nutzungsbedingungen durch die Konfiguration, die Oberfläche fragt nicht danach. Sonst fragt der Collector im Einmal-Modus einmal je Browser. Im Dauerbetrieb genügt die Zustimmung eines angemeldeten Benutzers einmal je Installation, der Collector merkt sie sich (bei einer geänderten Fassung der Bedingungen fragt er erneut) |
| `HC_UPDATE_CHECK` | Collector, Dauerbetrieb | nein | `on` | Nur Dauerbetrieb: bei jeder Anmeldung und einmal täglich die öffentliche Liste der Veröffentlichungen (GitHub) nach einer neueren Version fragen, ohne Angaben zum Collector, und eine neuere Version als Popup zeigen. Die Zentrale spielt dabei keine Rolle. `off` schaltet Anfrage und Hinweis fest ab; sonst entscheidet der Haken „Nach neuen Versionen fragen“ im Dialog „Nach Updates prüfen“ (Fußzeile, Standard an) |
| `HC_COLLECTOR_KEY` | Collector, Dauerbetrieb | im Dauerbetrieb | – | Schlüssel für gespeicherte Zugangsdaten, Base64 von genau 32 Bytes (`openssl rand -base64 32`) |
| `HC_COLLECTOR_KEY_FILE` | Collector, Dauerbetrieb | alternativ | – | Datei mit diesem Schlüssel (Docker-Secret). Hat `HC_COLLECTOR_KEY` keinen Wert, wird die Datei gelesen |
| `HC_CONNECTION_CODE` | Collector, Dauerbetrieb | nein | – | Verbindungscode für eine automatische Registrierung beim ersten Start (Rollout ohne Oberfläche) |
| `HC_TARGET_URL` | Collector, Dauerbetrieb | nein | – | Alternative zum Code: Adresse der Zentrale (zusammen mit den drei folgenden) |
| `HC_TARGET_TOKEN` | Collector, Dauerbetrieb | nein | – | Registrierungs-Token der Zentrale |
| `HC_TARGET_IMPORT_KEY` | Collector, Dauerbetrieb | nein | – | Import-Schlüssel der Zentrale (`NTXHC-IMPORT1.…`) |
| `HC_TARGET_RECEIPT_KEY` | Collector, Dauerbetrieb | nein | – | Quittungsschlüssel der Zentrale (Base64) |
| `HC_TARGET_CA` | Collector, Dauerbetrieb | nein | – | Optional: PEM der Zertifizierungsstelle der Zentrale (interne CA). Wirkt nur zusammen mit `HC_TARGET_URL`; mit `HC_CONNECTION_CODE` wird sie nicht gelesen, denn der Code enthält keine Zertifizierungsstelle. Eine Zentrale mit selbst signiertem oder internem Zertifikat wird deshalb mit den Einzelwerten und dieser Variable angebunden |
| `HC_IMPORT_KEY` | Collector, einmalig | nein | – | Nur `once`: Import-Schlüssel des Dienstleisters (`NTXHC-IMPORT1.…`). Leer: in der Oberfläche eingeben |
| `HC_ACCESS_TOKEN` | Collector, einmalig | nein | zufällig bei jedem Start | Nur `once`: Zugriffstoken für die Oberfläche |
| `HC_PASSWORD` | Collector, Kommandozeile | nur Kommandozeile | – | Passwort für `hccollector collect` (statt Eingabe in der Oberfläche) |
| `HC_LISTEN` | Collector | nein | `:8443` | Adresse und Port der Oberfläche im Container |
| `HC_DATA_DIR` | Collector | nein | `/data` | Datenverzeichnis (im Dauerbetrieb als Volume mounten) |
| `HC_TLS` | Collector | nein | `auto` | `auto` (selbstsigniertes Zertifikat) oder `off` (hinter einem Reverse Proxy) |
| `HC_TLS_CERT` | Collector | nein | – | PEM-Zertifikat |
| `HC_TLS_KEY` | Collector | nein | – | PEM-Schlüssel |
| `HC_PUBLIC_URL` | Collector | nein | – | Nur für den Link im Log (z. B. `https://collector.example.com`) |
| `HC_PUBLIC_PORT` | Collector | nein | `HC_PORT` | Nur für den Link im Log |
| `HTTPS_PROXY`, `NO_PROXY` | Collector | nein | – | Ausgehender Proxy für die Verbindung zur Zentrale |
| `HC_PORT` | Collector | nein | `8443` | Nur Compose: veröffentlichter Port |
| `HC_CONTAINER_NAME` | Collector | nein | `nc-collector` | Nur Compose: Containername |
| `HC_IMAGE` | Collector | nein | `ghcr.io/nucheck/nc-collector:latest` | Nur Compose: Image und Version (besser eine feste Version) |
