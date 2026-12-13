# Systemhaus-Variante

Deutsch · [English](en/systemhaus.md)

Dieses Dokument richtet sich an Dienstleister, die mehrere Kunden betreuen. Der Health Check läuft dann im **Systemhaus-Modus**: Eine Instanz verwaltet beliebig viele Kunden mit je eigenen Umgebungen und nimmt Daten von Collectors entgegen, die bei den Kunden laufen. Der Modus wird mit einem **Lizenzcode** freigeschaltet. Wer den Health Check nur für die eigene Umgebung nutzt, braucht dieses Dokument nicht, siehe [deployment.md](deployment.md).

## 1. Überblick

```
 Kunde                                           Systemhaus
┌────────────────────┐   verschlüsselte Datei   ┌─────────────────────────┐
│ Prism Central      │   (.ntxhc, signiert,     │ Health Check            │
│   ▲ lesend         │    Ende-zu-Ende)         │ (Systemhaus-Modus)      │
│ Collector ─────────┼─────────────────────────▶│  Empfang /ingest/v1/    │
│ einmalig oder      │   nur ausgehend, HTTPS   │  Auswertung, Berichte   │
│ im Dauerbetrieb    │                          │  mehrere Kunden         │
└────────────────────┘                          └─────────────────────────┘
```

- **Direkt:** Der Health Check erreicht das Prism Central des Kunden selbst (VPN, Standleitung) und sammelt, bewertet und berichtet.
- **Collector einmalig:** Der Kunde sammelt mit dem Collector-Container und übergibt die verschlüsselte Datei. Das Systemhaus importiert sie.
- **Collector im Dauerbetrieb:** Der Collector liefert nach Zeitplan (Standard vierteljährlich) automatisch. Beim Kunden muss nichts von außen erreichbar sein.

## 2. Voraussetzungen

- Ein **Lizenzcode** für den Systemhaus-Modus. Ihn stellt der Hersteller aus.
- Für den Empfang eine **öffentliche Adresse mit gültigem Zertifikat** und ein Reverse Proxy. Die Adresse ist frei wählbar, öffentlich wird nur der Pfad `/ingest/v1/`.
- Die Oberfläche des Health Checks bleibt **intern**, per VPN oder mit IP-Filter. Sie gehört nicht ins offene Internet.
- Die Grundlagen (Images, Schlüssel, Compose) stehen in [deployment.md](deployment.md).

## 3. Health Check im Systemhaus-Modus starten

In `.env.prod` (angelegt nach [deployment.md](deployment.md), Abschnitt 3.1) den Modus und die Lizenz eintragen:

```sh
HC_MODE=msp
HC_LICENSE=<Lizenzcode>
HC_PUBLIC_URL=https://hc.example.com
```

Dann mit der Zusatzdatei für den Empfang starten. Sie schaltet einen zweiten Listener ein, der **nur** `/ingest/v1/` bedient (keine Oberfläche, keine Cookies):

```sh
docker compose -p prod --env-file .env.prod -f docker-compose.yml -f docker-compose.ingest.yml pull
docker compose -p prod --env-file .env.prod -f docker-compose.yml -f docker-compose.ingest.yml up -d
```

`HC_MODE` wird nur beim allerersten Start angewendet, danach gilt die Einstellung in der Oberfläche. Der Lizenzcode lässt sich auch dort eintragen (Einstellungen → Lizenz). Mit `HC_MODE_LOCKED=true` ist der Modus in der Oberfläche nicht änderbar. Ohne gültige Lizenz bleibt der Systemhaus-Modus ausgeschaltet.

## 4. Empfang für Collectors einrichten

1. **Reverse Proxy:** Nur den Pfad `/ingest/v1/` an den Ingest-Port des Containers weiterleiten (Port `8444` im Container, auf dem Host `HC_INGEST_PORT`, Standard `8445`). Fertige Beispiele für nginx, Traefik und Caddy stehen in [betrieb.md](betrieb.md), Abschnitt 5. Setze `HC_INGEST_TRUST_PROXY=true` nur hinter einem Proxy, der `X-Forwarded-For` überschreibt.
2. **Adresse eintragen:** In der Oberfläche unter *Einstellungen → Schnittstelle für Collectors* die öffentliche Adresse eintragen und den Empfang einschalten. Dort stehen auch der feste Pfad und die Schlüssel.
3. **Prüfen:** Der Ingest-Pfad muss `401` antworten, alles andere `404`.

```sh
curl -i -X POST https://hc.example.com/ingest/v1/ping     # erwartet: 401
curl -i https://hc.example.com/                           # erwartet: 404
```

Endet die Lizenz, antwortet der Empfang mit `503`. Die Collectors puffern ihre Lieferungen und liefern nach der Erneuerung selbstständig nach.

**Zertifikat des Empfangs:** Collectors prüfen das Zertifikat der öffentlichen Adresse gegen die üblichen öffentlichen Zertifizierungsstellen. Ein selbstsigniertes Zertifikat (der Container allein, ohne Proxy davor) oder das einer internen CA akzeptieren sie nicht, die Registrierung scheitert dann mit „certificate signed by unknown authority“. Der Normalfall ist ein Reverse Proxy mit öffentlichem Zertifikat. Wer eine interne CA einsetzt, registriert den Collector nicht mit dem Verbindungscode, sondern mit den Einzelwerten `HC_TARGET_URL`, `HC_TARGET_TOKEN`, `HC_TARGET_IMPORT_KEY` und `HC_TARGET_RECEIPT_KEY` samt dem PEM der CA in `HC_TARGET_CA` (Variablen siehe [betrieb-collector.md](betrieb-collector.md), Abschnitt 4). Die Einzelwerte stehen im Verbindungscode (Base64-kodiertes JSON hinter `NTXHC-ENROLL1.`), die Oberfläche zeigt sie nicht einzeln. In der `.env`-Datei des Collectors steht das PEM in Anführungszeichen, Zeilenumbrüche als `\n`.

## 5. Kunden und Collectors

### 5.1 Einmaliger Collector

Unter *Einstellungen → Collector-Import* steht der **Import-Schlüssel** dieser Instanz (`NTXHC-IMPORT1.…`) mit einem fertigen `docker run`-Befehl. Der Kunde startet den Collector mit `HC_IMPORT_KEY`, sammelt und schickt die Datei. Beim Kunden wird sie über „Health Check importieren“ importiert. Eine Datei wird nur für die Instanz angenommen, für die sie erzeugt wurde.

### 5.2 Collector im Dauerbetrieb

1. Auf der Kundenseite **„Collector anlegen“** wählen, optional die Umgebung festlegen. Der **Verbindungscode** wird **einmal** angezeigt, gilt einmal und läuft nach 7 Tagen ab.
2. Den Code dem Kunden übergeben. Er trägt ihn im Collector ein und gibt dort die Zugangsdaten für sein Prism Central ein, siehe [deployment.md](deployment.md), Abschnitt 4.2.
3. Lieferungen landen in der Umgebung, die zu den Clustern passt. Ist sie nicht vorhanden, wird sie angelegt. Gehört ein Cluster schon zu einem anderen Kunden, wird **nichts zugeordnet**: Die Lieferung wartet, bis sie zugeordnet oder verworfen wird (nach 30 Tagen automatisch).

Zustände in der Liste: „Überfällig“ heißt, dass die geplante Lieferung 7 Tage ausgeblieben ist, „Offline“, dass der Collector seit 3 Tagen kein Lebenszeichen gesendet hat. Pausiert der Kunde den Versand, steht das ausdrücklich da und zählt nicht als überfällig. Die Zentrale erfährt die Pause mit dem nächsten Lebenszeichen (höchstens eins je 5 Minuten), also nach bis zu 5 Minuten.

## 6. Betrieb und Pflege

| Aufgabe | Wo und wie |
|---|---|
| Schlüssel der Zentrale wechseln | *Einstellungen → Schnittstelle für Collectors*. Normaler Wechsel mit 90 Tagen Übergangszeit, erzwungen ohne. Ablauf in [betrieb.md](betrieb.md), „Schlüsselwechsel der Zentrale“ |
| Lizenz erneuern | *Einstellungen → Lizenz*. Bis dahin puffern die Collectors |
| Collector-Versionen prüfen | Seite *Collector-Versionen* in der Seitenleiste: je Kunde die Version jedes Collectors und ob sie älter ist als die Zentrale. Filter nach Kunde, Version und Stand, Suche, dazu „CSV“ und „Kopieren“ mit Ansprechpartner, um Kunden mit älteren Collectors anzuschreiben. Ältere Collectors liefern weiter, es fehlt nur, was erst eine neuere Version sammelt. Empfehlung für Kunden: automatisch aktualisieren, siehe [betrieb-collector.md](betrieb-collector.md), „Aktualisieren“ |
| Collector sperren | Auf der Kundenseite. Der gesperrte Collector liefert nicht mehr, der Kunde sieht den Grund |
| Collector löschen | Nur wartende, gesperrte und abgemeldete. Ein aktiver muss erst gesperrt werden. Health Checks aus seinen Lieferungen bleiben |
| Datensicherung | Volume und Hauptschlüssel getrennt sichern, siehe [betrieb.md](betrieb.md), Abschnitt 6 |

## 7. Sicherheit

- Jede Lieferung ist vom Collector **signiert** und **Ende-zu-Ende verschlüsselt**, ein Proxy sieht nur Chiffretext. Quittungen sind signiert.
- Pro Lieferung höchstens 64 MiB, pro Collector höchstens 3 Lieferungen je Stunde. Fehlgeschlagene Anmeldungen sind für den Aufrufer nicht unterscheidbar.
- Gespeicherte Daten sind verschlüsselt, Rohdaten werden nach 12 Monaten gelöscht. Es gibt keine Telemetrie. Was gelesen wird und was nie, beschreibt [gesammelte-daten.md](gesammelte-daten.md).
- Das Protokoll im Einzelnen steht in [schnittstelle-ingest.md](schnittstelle-ingest.md).
