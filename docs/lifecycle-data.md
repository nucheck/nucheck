# Lebenszyklus-Daten (EOL/EOS) pflegen

Deutsch · [English](en/lifecycle-data.md)

Die EOL-Checks bewerten, ob Wartung und Support einer Version oder Hardware noch laufen:
- `sw.aos.eol`: AOS
- `pc.software.eol`: Prism Central
- `files.health.version-supported`: Nutanix Files (je File Server, nur mit Files-Modul)
- `objects.health.version-supported`: Nutanix Objects (je Object Store, nur mit Objects-Modul)
- `hw.platform-eol`: Hardware-Plattform der Hosts

Die Daten dafür stammen aus den **End-of-Life-Listen im Nutanix-Support-Portal**. Sie werden **pro Installation geladen**: automatisch aus dem Portal oder per CSV-Upload. Mit der App ausgeliefert werden sie nicht, denn Nutanix kennzeichnet sie als vertrauliche Referenzdaten.

## Automatisch aus dem Nutanix-Portal (Standard)

Die EOL-Listen sind **öffentlich, ohne Login**. Das Portal liefert sie als JSON über
`https://portal.nutanix.com/api/v1/eol/find?type=<NOS|PC|PLATFORM|FILES|OBJECTS-SERVICE|MOVE|ATLAS_CONTROLLER>`, mit denselben Daten wie die CSV-Downloads.

- **Einstellungen → Lebenszyklus-Daten:**
  - „Jetzt aktualisieren“ lädt alle Listen sofort.
  - Die automatische Aktualisierung steht standardmäßig auf **wöchentlich**, wählbar sind auch täglich oder aus.
  - Der erste Abruf läuft etwa eine Minute nach dem Start.
- **Fehler:** Schlägt eine Liste fehl, bleiben ihre bisherigen Daten erhalten. Der Fehler wird in **Einstellungen → Referenzdaten** angezeigt, mit einem Hinweis, den Entwickler zu informieren (siehe [reference-data.md](reference-data.md)). Dort steht auch, wie die Listen geprüft werden: lesbare Daten, kein starker Rückgang der Einträge, mindestens ein lesbares Datum.
- **„Latest Version“:** Die API liefert sie nicht mit. Die App bildet sie wie das Portal pro Release-Linie (Major.Minor), z. B. 7.6 → 7.6.0.11.
- **Proxy:** Im Container `HTTPS_PROXY` und ggf. `NO_PROXY` setzen. Beide Variablen sind in `docker-compose.yml` vorbereitet.
- **Hinweis:** Die Schnittstelle ist nicht offiziell dokumentiert. Ändert Nutanix sie, schlägt der Abruf mit einer Fehlermeldung fehl. Dann den CSV-Upload nutzen.

## Ohne Internetzugang: CSV-Upload

**Voraussetzung:** keine, die Seiten sind ohne Login erreichbar.

| Liste | Portal-Seite | Dateiname (Download) | Verwendung |
|---|---|---|---|
| AOS | https://portal.nutanix.com/page/documents/eol/list?type=aos | `NOS_EOL_information_list.csv` | Check `sw.aos.eol` |
| Prism Central | https://portal.nutanix.com/page/documents/eol/list?type=pc | `PC_EOL_information_list.csv` | Check `pc.software.eol` |
| Hardware-Plattformen | https://portal.nutanix.com/page/documents/eol/list?type=platform | `PLATFORM_EOL_information_list.csv` | Check `hw.platform-eol` |
| Files | https://portal.nutanix.com/page/documents/eol/list?type=files | `FILES_EOL_information_list.csv` | Check `files.health.version-supported` |
| Objects | https://portal.nutanix.com/page/documents/eol/list?type=objects | `OBJECTS-SERVICE_EOL_information_list.csv` | Check `objects.health.version-supported` |
| Move | https://portal.nutanix.com/page/documents/eol/list?type=move | `MOVE_EOL_information_list.csv` | gespeichert |
| Flow Network Controller | https://portal.nutanix.com/page/documents/eol/list?type=atlas_controller | `ATLAS_CONTROLLER_EOL_information_list.csv` | gespeichert |

**So werden sie hochgeladen:**
1. Einstellungen → Lebenszyklus-Daten öffnen und „Ohne Internetzugang? CSV-Dateien manuell hochladen“ wählen. Hochladen dürfen nur Administratoren.
2. Die Dateien in das Feld ziehen. Mehrere Dateien auf einmal sind möglich.
   - Das Produkt wird an der Kopfzeile erkannt.
   - Die Daten dieses Produkts werden ersetzt.

**Gilt für beide Wege:**
- Health Checks, die noch im Review sind, werden mit **„Neu bewerten“** aktualisiert. Abgeschlossene Health Checks bleiben unverändert.
- Die App merkt sich zu jeder Liste die Quelle, den Zeitpunkt, wer sie geladen hat und die Zahl der Einträge.
- Ist eine Liste **älter als 90 Tage**, markiert die App sie als veraltet.

## Bewertung

**Versionen (AOS, Prism Central):**
1. Die App sucht zuerst die exakte Version.
2. Fehlt sie, nimmt sie die Release-Linie, z. B. `7.6.0.8` → `7.6`.
3. Die „Latest Version“ der Linie erscheint im Ergebnis als Upgrade-Hinweis.

| Status | Bedingung |
|---|---|
| Handlungsbedarf | Das Support-Ende (EOSL) ist überschritten. |
| Verbesserungspotenzial | Das Wartungsende (EOM) ist erreicht, es gibt keine Patches mehr. |
| OK | Die Wartung läuft. EOM und EOSL stehen trotzdem im Ist-Wert. |
| Info | Nutanix hat noch keine Termine veröffentlicht. |
| Nicht prüfbar | Die Liste wurde nicht hochgeladen, oder die Version bzw. das Modell steht nicht darin. |

**Hardware:**
- Die App vergleicht das Modell jedes Hosts mit der Spalte „Platform“. Groß-/Kleinschreibung und Bindestriche spielen keine Rolle.
- Gibt es ein Modell mit mehreren Prozessorgenerationen, leitet die App die Generation aus dem CPU-Modell ab, z. B. Xeon Gold 62xxR → „Cascade Lake Refresh“.
- Ist die Generation nicht eindeutig, gilt das **früheste** Support-Ende. Im Ergebnis steht dann „CPU-Generation unklar“.
- Hosts, deren Modell nicht in der Liste steht, erscheinen als Hinweis, z. B. nicht zertifizierte Hardware.

## Nicht enthalten

Für AHV, NCC, Foundation und LCM gibt es keine eigenen EOL-Listen. Ihre Versions-Checks laufen weiter über LCM bzw. die Versionsschwellen im Katalog.
