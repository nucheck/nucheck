# Schnittstelle für Collectors (`/ingest/v1`)

Deutsch · [English](en/schnittstelle-ingest.md)

Diese Beschreibung ist für alle, die den Empfang betreiben, absichern oder einen eigenen Client bauen wollen. Der Collector von nucheck ist die Referenz. Betrieb und Proxy-Beispiele: [betrieb.md](betrieb.md), Abschnitt 5.

## 1. Überblick

Ein Collector (beim Kunden) sammelt lesend aus Prism Central und liefert das Ergebnis als **verschlüsselte Datei** (`.ntxhc`) an einen Health Check im Systemhaus-Modus. Der Collector baut nur Verbindungen **nach außen** auf. Die Schnittstelle ist so gebaut, dass auf dem Weg weder gelesen noch gefälscht werden kann:

| Ziel | Mittel |
|---|---|
| Vertraulichkeit | Die Datei ist **Ende-zu-Ende** für den Import-Schlüssel der Zentrale verschlüsselt. Ein Proxy, ein Log oder ein Backup des Proxys sehen nur Chiffretext. Dazu kommt TLS |
| Echtheit der Lieferung | Jede Anfrage ist mit dem Schlüssel des Collectors **signiert**. Die Signatur deckt Kennung, laufende Nummer, Zeit, Prüfsumme und Länge ab |
| Echtheit der Antwort | Die Zentrale **signiert Quittungen und Richtlinien** mit ihrem Quittungsschlüssel. Ein Proxy kann kein „angekommen“ vortäuschen |
| Wiedereinspielung | Laufende Nummer je Collector (muss steigen), eindeutige Lieferungs-ID, enges Zeitfenster |
| Vertrauensanker | Der **Verbindungscode** enthält Adresse, Import-Schlüssel und Quittungsschlüssel der Zentrale. Es gibt kein Pinning des TLS-Zertifikats |

Der Empfang läuft auf einem **zweiten Listener** (`HC_INGEST_LISTEN`), der ausschließlich `/ingest/v1/…` bedient: keine Oberfläche, keine Cookies. Alles andere antwortet `404`.

## 2. Verbindungscode

Ein String `NTXHC-ENROLL1.<Base64url-JSON>`, einmal angezeigt:

```json
{ "v": 1, "url": "https://hc.example.com", "name": "Systemhaus Beispiel",
  "importKey": "NTXHC-IMPORT1.…", "receiptKey": "<öffentlicher Schlüssel, Base64>",
  "token": "<Einmal-Token>", "expires": "2026-11-27T12:00:00Z", "ca": "<PEM, optional>" }
```

- `url` ist die frei wählbare öffentliche Adresse des Systemhauses. Der Pfad ist immer `/ingest/v1/`.
- `ca` ist optional: eine zusätzliche CA für interne Zertifizierungsstellen.
- Die Zentrale speichert nur den **Hash** des Tokens. Der Code gilt einmal und läuft ab (Standard 7 Tage, 1 Stunde bis 30 Tage).
- Klartext-`http://` ist nur für Loopback erlaubt.

## 3. Endpunkte

Alle Antworten sind JSON mit `Cache-Control: no-store`. Zeiten sind UTC im Format `RFC 3339` auf die Sekunde (`2026-11-20T12:00:00Z`).

| Methode und Pfad | Authentifizierung | Zweck |
|---|---|---|
| `GET /ingest/v1/info` | keine | `{"protocol":1}`, sonst nichts |
| `POST /ingest/v1/enroll` | Einmal-Token im Body | Registrierung |
| `POST /ingest/v1/deliveries` | Signatur (Lieferung) | Datei senden, Body = `.ntxhc` |
| `GET /ingest/v1/deliveries/{id}` | Signatur (Anfrage) | Zustand einer Lieferung abfragen |
| `POST /ingest/v1/ping` | Signatur (Anfrage) | Lebenszeichen, liefert die Richtlinie |
| `POST /ingest/v1/deregister` | Signatur (Anfrage) | Der Kunde meldet den Collector ab |

### 3.1 Registrierung

Anfrage: `{"token":"…","publicKey":"<öffentlicher Schlüssel, Base64>","version":"0.1.0","name":"…"}`.
Antwort `200`: `{"collectorId":"<UUID>","receipt":"<Signatur>","policy":"<JSON als String>","policySig":"<Signatur>"}`.
Der Client **muss** `receipt` (Text `enrolled` über die Kennung und die Prüfsumme des öffentlichen Schlüssels) und `policySig` mit dem Quittungsschlüssel aus dem Verbindungscode prüfen. Fehlerfälle sehen für den Aufrufer **gleich** aus (`401`): unbekanntes, abgelaufenes, benutztes oder gesperrtes Token.

### 3.2 Lieferung

Header:

| Header | Inhalt |
|---|---|
| `Authorization` | `NTXHC-SIG1 id=<collectorId>, sig=<Base64>` (strikt: genau diese beiden Felder, je einmal) |
| `X-NTXHC-Delivery` | Lieferungs-ID (UUID, vom Collector erzeugt, Idempotenzschlüssel) |
| `X-NTXHC-Seq` | laufende Nummer, steigend; Lücken sind erlaubt |
| `X-NTXHC-Time` | Zeitpunkt der Signatur |
| `X-NTXHC-SHA256` | Prüfsumme der Datei (hex) |
| `Content-Length` | Länge der Datei (Pflicht, kein Chunked) |

Die Zentrale prüft **vor dem Lesen des Bodys**: Größe, Kennung, Signatur, Zeitfenster, laufende Nummer. Erst danach wird die Datei in den Spool geschrieben und gegen die signierte Prüfsumme verglichen. Antwort `202`:

```json
{ "deliveryId": "<UUID>", "status": "accepted" }
```

mit dem Header `X-NTXHC-Receipt` (Signatur über Lieferungs-ID, Status und Prüfsumme). Der Client darf seine Kopie erst nach einer **gültigen** Quittung verwerfen. Die Verarbeitung läuft danach asynchron; `GET /deliveries/{id}` liefert den Zustand:

| Status | Bedeutung |
|---|---|
| `accepted` | liegt im Spool, wird verarbeitet (auch während der Verarbeitung) |
| `processed` | Health Check wurde erzeugt |
| `held` | wartet auf eine Entscheidung im Systemhaus (zum Beispiel Cluster gehört zu einem anderen Kunden). Der Grund wird dem Collector **nicht** genannt, er würde andere Kunden nennen |
| `rejected` | nach der Annahme abgelehnt, `code` nennt den Grund (z. B. `unsupported_version`, `key_unknown`, `malformed`) |
| `failed` | Verarbeitung fehlgeschlagen |

Dieselbe Lieferungs-ID noch einmal gesendet: Antwort mit dem ursprünglichen Zustand und derselben Quittung, **kein zweiter Health Check**.

### 3.3 Lebenszeichen

`POST /ingest/v1/ping` mit `{"version","state":"ok|paused|error","lastSuccess","nextDue","intervalSecs","buffered","receiptKeyId","importKeyId"}`. `receiptKeyId` (16 Hex-Zeichen) und `importKeyId` (`XXXX-XXXX-XXXX`) sind die **Kennungen** der Schlüssel der Zentrale, die der Collector nutzt, nie die Schlüssel selbst. Sie sind optional (ältere Collectors senden sie nicht). Die Zentrale merkt sich Zustand, Version, Schlüsselkennungen und nächste geplante Lieferung (Grundlage für „überfällig“, „offline“, „pausiert“ und für die Anzeige, ob ein Collector die aktuellen Schlüssel nutzt) und antwortet mit der signierten Richtlinie:

```json
{ "policy": "{\"minVersion\":\"0.1.0\",\"latestVersion\":\"0.3.0\",\"maxBytes\":67108864,\"serverTime\":\"…\",\"rollover\":{…}}", "policySig": "<Signatur>" }
```

`policy` ist ein **String**: die Signatur gilt über genau diese Bytes. Verlangt `minVersion` eine neuere Version, antwortet die Zentrale auf Lieferungen mit `422 unsupported_version`.

### 3.4 Abmelden

`POST /ingest/v1/deregister` (signiert, leerer Body). Der Zustand des Collectors wird „vom Kunden abgemeldet“. Es werden keine Daten gelöscht.

## 4. Signaturen

Alle Signaturen gelten für einen festen Text aus Zeilen, getrennt durch `\n`. Jeder Wert wird vorher streng geprüft (UUID, 64 hex, kein Zeilenumbruch), damit zwei verschiedene Nachrichten nie denselben Text ergeben. Die Präfixe unterscheiden die Nachrichtenarten, eine Signatur ist nie für eine andere gültig. Signatur und Schlüssel sind Base64 (Standard-Alphabet).

| Präfix | Unterzeichner | Text (Zeilen) |
|---|---|---|
| `NTXHC-DELIVERY1` | Collector | Collector-ID, Lieferungs-ID, `seq`, Zeit, Prüfsumme der Datei, Länge |
| `NTXHC-REQUEST1` | Collector | Collector-ID, Methode (`GET`/`POST`), Pfad, Zeit, Prüfsumme des Bodys (leerer Body: Prüfsumme des leeren Strings) |
| `NTXHC-RECEIPT1` | Zentrale | Lieferungs-ID, Status, Prüfsumme der Datei (bei der Registrierung: Collector-ID, `enrolled`, Prüfsumme des öffentlichen Collector-Schlüssels) |
| `NTXHC-POLICY1` | Zentrale | Prüfsumme der Richtlinien-Bytes |
| `NTXHC-ROLLOVER1` | Zentrale (alter Schlüssel) | neuer Quittungsschlüssel, neuer Import-Schlüssel, Ablaufzeit der alten |

**Zeitfenster:** `X-NTXHC-Time` darf höchstens **10 Minuten** von der Uhr der Zentrale abweichen. Sonst `409 clock` mit der Zeit der Zentrale; ein Collector mit falscher Uhr zeigt das an.

## 5. Fehler

Fehler sind `{"code":"…","message":"…"}`; je nach Code kommen `lastSeq`, `serverTime` oder `minVersion` dazu. Der Collector richtet sich nach dem `code`, nicht nach dem Text.

| Code | HTTP | Reaktion des Collectors |
|---|---|---|
| `malformed` | 400 | nicht wiederholen, Hinweis |
| `unauthorized` | 401 | unbekannter Collector und falsche Signatur sind **nicht unterscheidbar**; Collector hört auf, Hinweis „neu registrieren“ |
| `revoked` | 403 | nur nach gültiger Signatur gemeldet; Collector hört auf |
| `stale_sequence` | 409 | mit `lastSeq + 1` neu signieren und einmal wiederholen (zum Beispiel nach Wiederherstellung der Zentrale aus einem Backup) |
| `clock` | 409 | später wiederholen, Uhr prüfen |
| `too_large` | 413 | diese Lieferung scheitert, nicht wiederholen |
| `unsupported_version`, `key_unknown` | 422 | nicht wiederholen: Collector aktualisieren bzw. neuen Verbindungscode einlesen |
| `rate_limited` | 429 | nach `Retry-After` |
| `unavailable` | 503 | später wiederholen: Empfang aus, Lizenz abgelaufen, Spool oder Warteschlange voll, interner Fehler |

Wiederholungen: Pause 1 Minute, verdoppelt bis höchstens 6 Stunden; `Retry-After` hat Vorrang. Solange die Zentrale nicht annimmt, bleiben die letzten 4 Lieferungen (höchstens 256 MiB) im Puffer des Collectors.

## 6. Grenzen (Standardwerte)

| Grenze | Wert |
|---|---|
| Größe einer Lieferung | 64 MiB |
| entpackter Inhalt | 256 MiB (Schutz gegen Zip-Bomben) |
| Lieferungen je Collector | 3 je Stunde |
| Lebenszeichen | höchstens eins je 5 Minuten (sonst `429 rate_limited`); der Collector sendet täglich und bei Änderungen, eine Änderung kurz nach dem letzten Lebenszeichen wartet, bis die 5 Minuten um sind |
| Registrierungen je Adresse | 10 je Stunde |
| Anfragen ohne gültige Signatur je Adresse | 30 je Minute |
| Spool | 2 GiB; angehaltene Lieferungen je Kunde: 20 |
| wartende Lieferungen | 1000 |
| angehaltene Lieferungen | werden nach 30 Tagen verworfen |
| Verzögerung der Lieferung | 0 bis 30 Minuten zufällig nach der geplanten Zeit |

## 7. Schlüsselwechsel

**Normaler Wechsel:** Die signierte Richtlinie enthält ein `rollover` mit dem neuen Quittungs- und Import-Schlüssel, **signiert vom alten Quittungsschlüssel**. Der Client prüft zuerst diese Signatur mit dem Schlüssel, den er schon hat, und danach die Richtlinie mit dem neuen. Nur die geprüfte Kette wird übernommen. Die alten Schlüssel bleiben **90 Tage** gültig. Die Ankündigung steht auch in der Antwort auf eine Registrierung mit einem älteren Verbindungscode. Der Collector meldet mit jedem Lebenszeichen die Kennungen seiner Schlüssel; die Zentrale ordnet ihn danach ein: `current` (aktuelle Schlüssel), `previous` (noch die Schlüssel, die der laufende Wechsel ersetzt), `stale` (Schlüssel, die nicht mehr angenommen werden) oder `unknown` (nichts gemeldet).

**Übergangszeit beenden:** Die Zentrale verwirft die alten Schlüssel sofort. Collectors, die den Wechsel noch nicht übernommen hatten, werden `stale`.

**Erzwungener Wechsel:** Neue Schlüssel, alte sofort ungültig, **ohne** `rollover` (eine Ankündigung mit dem alten, möglicherweise offengelegten Schlüssel wäre fälschbar). Ein Client erkennt das daran, dass die Richtlinie nicht mit dem bekannten Schlüssel signiert ist. Er behält seine Schlüssel, meldet es dem Benutzer (nicht als Netzwerkfehler) und wartet auf einen neuen Verbindungscode. Er darf es nicht als Beweis für eine Fälschung oder für eine Rotation werten: beides sieht gleich aus.

Ein Client, der länger als 90 Tage nichts von der Zentrale hört, braucht einen neuen Verbindungscode. Ein weiterer normaler Wechsel ist während der Übergangszeit nicht möglich (`409` in der Verwaltung).

## 8. Dateiformat `.ntxhc`

```
"NTXHC-BUNDLE1\n"
{"v":1,"kid":"<Kennung des Empfängerschlüssels>","epk":"<Base64, flüchtiger öffentlicher Schlüssel>","nonce":"<Base64>"}\n
Chiffretext eines ZIP-Archivs
```

Der Schlüssel der Datei wird aus einem gemeinsamen Geheimnis von flüchtigem Schlüssel und Import-Schlüssel der Zentrale abgeleitet. Die Kopfzeile ist als zusätzliche Daten authentifiziert. Das ZIP enthält `manifest.json`, `facts.json`, `provenance.json`, `coverage.json`, `conflicts.json`, `area-errors.json` und `raw.zip` (die API-Antworten, Geheimnisse geschwärzt). Es enthält **keine Zugangsdaten**. Was gesammelt wird: [gesammelte-daten.md](gesammelte-daten.md). Das Fakten-Schema: [../catalog/facts-schema.md](../catalog/facts-schema.md).

Die Zentrale prüft an der Tür nur die Kopfzeile (Format, Schlüsselkennung). Entschlüsseln, Entpacken (mit Größenbegrenzung) und Auswerten geschieht danach im Hintergrund; beschädigte Dateien werden dort abgelehnt (`malformed`) und nicht wiederholt.

## 9. Die Zentrale bei der Arbeit

1. **Zuordnung:** Cluster und Prism Central der Datei werden mit den bekannten Umgebungen des Kunden verglichen. Die Datei kann **nie** den Kunden bestimmen: der Kunde ergibt sich aus dem Collector.
2. Passt eine Umgebung des Kunden, landet die Lieferung als neuer Health Check darin (Verlauf bleibt erhalten). Ist keine vorhanden, wird sie angelegt.
3. Gehört ein Cluster schon zu einem **anderen** Kunden, wird nichts zugeordnet: die Lieferung wird angehalten (`held`) und wartet auf eine Entscheidung im Systemhaus.
4. Fakten und Rohdaten werden verschlüsselt gespeichert, die Datei im Spool wird gelöscht.

## 10. Verwaltung (nicht Teil des Collector-Protokolls)

Die Oberfläche des Systemhauses nutzt eigene Endpunkte unter `/api/v1` (angemeldet, mit Rollen): Collectors je Kunde anlegen, sperren und löschen, Lieferungen und angehaltene Lieferungen verwalten, Einstellungen der Schnittstelle, Schlüsselwechsel (`POST /settings/import-key/rotate` mit `{"mode":"force","confirm":true}` für den erzwungenen Wechsel, `POST /settings/import-key/end-transition`). Sie sind **nicht** über den Ingest-Port erreichbar.
