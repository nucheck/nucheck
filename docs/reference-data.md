# Referenzdaten aus dem Nutanix-Portal

Deutsch · [English](en/reference-data.md)

Mehrere Checks vergleichen die Ist-Werte eines Kunden mit Angaben, die **nicht aus den Clustern** kommen, sondern aus dem Nutanix-Support-Portal:

| Referenzdaten | Checks | Beschreibung |
|---|---|---|
| **EOL/EOS-Listen** | `sw.aos.eol`, `pc.software.eol`, `hw.platform-eol` | Wartungs- und Support-Ende von AOS, Prism Central und Hardware. Siehe [lifecycle-data.md](lifecycle-data.md). |
| **Konfigurations-Maximums** | `lim.*`, `pc.limits.*` | Grenzwerte je Produkt und Version, zum Beispiel Hosts je Cluster oder VMs je Prism Central. |

Beides wird **pro Installation geladen** (Einstellungen → Referenzdaten) und nicht mit der App ausgeliefert.

## Zustand der Referenzdaten (Einstellungen → Referenzdaten)

Die Seite zeigt oben, ob alle Quellen vorhanden und lesbar sind. Jede Quelle hat einen von vier Zuständen:

| Zustand | Bedeutung |
|---|---|
| **in Ordnung** | Der letzte Abruf oder Upload war erfolgreich, die Daten sind jünger als 90 Tage. |
| **älter als 90 Tage** | Die Daten sind vorhanden, wurden aber lange nicht aktualisiert. |
| **Fehler** | Der letzte Abruf oder Upload ist fehlgeschlagen oder die Antwort ließ sich nicht lesen. Waren früher Daten da, **bleiben sie erhalten und werden weiter verwendet**. Die Anzeige sagt das ausdrücklich. |
| **nicht geladen** | Es wurden noch nie Daten geladen. |

Bei einem Problem erscheint:
- eine Meldung mit der betroffenen Quelle, dem Fehlertext und dem Zeitpunkt des letzten Erfolgs,
- der Hinweis **„Bitte den Entwickler informieren“** mit einem **Diagnoseblock** (App-Version, Zeitpunkt, Quelle, Fehler), der sich kopieren oder per E-Mail senden lässt,
- ein Banner auf allen anderen Seiten, solange ein Problem besteht.

**Ein Fehler beim Laden oder Lesen bedeutet meist, dass Nutanix das Format im Portal geändert hat.** Das lässt sich nur im Programm beheben, deshalb gehört der Entwickler informiert.

Die Kontaktangabe für den Hinweis ist konfigurierbar: Umgebungsvariable `HC_SUPPORT_CONTACT` (zum Beispiel eine E-Mail-Adresse). Enthält sie ein `@`, erscheint zusätzlich der Knopf „Per E-Mail senden“.

### Was bei fehlenden Daten mit den Checks passiert
Checks, die von fehlenden oder fehlerhaften Referenzdaten abhängen, sind **„nicht prüfbar“**, mit der Begründung und dem Verweis auf die Datenquelle. Sie melden nie fälschlich „in Ordnung“. Fehlt nur ein einzelner Grenzwert, weil eine alte Version ihn nicht kennt, nennt der Check den Namen des Grenzwerts.

## Wie die Daten geprüft werden

Beim Abruf wird jede Antwort streng geprüft. Ein Verstoß ist ein **Fehler**, nie „keine Grenzwerte“:

- Die Antwort ist gültiges JSON und nicht leer.
- Pflichteinträge sind vorhanden (zum Beispiel „Guest VMs“ bei Prism Central, „Hosts per cluster“ bei AHV). Fehlt einer, hat sich das Format geändert.
- **EOL-Listen:** In einer Liste mit mindestens drei Zeilen muss mindestens ein Datum lesbar sein.
- **Rückgang:** Eine Tabelle oder Liste mit weniger als der Hälfte der bisherigen Einträge wird **nicht übernommen**, die alten Daten bleiben und der Fehler wird gemeldet.
- Ein Fehler bei einem Produkt oder einer Version betrifft die anderen nicht.

Ältere Versionen haben weniger oder anders benannte Einträge (zum Beispiel hat AHV für AOS 6.5 keine „Powered on VMs per cluster“). Das gilt als gültiger Datenstand und nicht als Formatfehler.

## Konfigurations-Maximums

### Quelle
Die öffentliche Schnittstelle des Portals (ohne Login), dieselbe, die die Seite https://portal.nutanix.com/page/documents/configuration-maximum/list benutzt:

- `GET /api/v1/config_max/products`: Produkte und Versionen
- `GET /api/v1/config_max/config_maximum?product_name=…&firmware_version=…`: Grenzwerte einer Version

### Alle Produkte
Geladen und gespeichert werden Plattform **und Module**. Für Files und Objects gibt es Checks (je nach Version des File Servers bzw. Object Stores), für Flow noch nicht, die Daten liegen aber schon bereit, sobald das Modul gebaut ist. Die Tabelle einer Modul-Version wird nach der **genauen Version** gewählt: Die Tabelle „5.3.1“ gilt für 5.3.1.2, die genauere Tabelle zuerst, eine Tabelle „5.4“ für 5.4.0.1. Gibt es keine Tabelle der Version, nennt der Check die ersatzweise genutzte ältere Tabelle.

| Schlüssel | Produkt im Portal | Verwendung |
|---|---|---|
| `pc` | Prism Central | Checks `pc.limits.*` |
| `aos` | AOS Storage | Checks `lim.aos.*` |
| `ahv` | AHV | Checks `lim.ahv.*` |
| `dr` | Nutanix Disaster Recovery | Check `pc.limits.dr-policy-vms` |
| `drpd` | Disaster Recovery - Protection Domain | keine Prüfung |
| `files` | Nutanix Files | Modul, Checks `files.capacity.*` |
| `objects` | Nutanix Objects | Modul, Check `objects.capacity.buckets-per-store` |
| `fns` | Flow Network Security | Modul |
| `fns-ng` | Flow Network Security Next-Gen | Modul |
| `fvn` | Flow Virtual Networking | Modul |
| `flow` | FLOW (Flow Controller) | Modul |

### Geladene Produkte und Versionen
Geladen werden **nur Versionen ab AOS 6.5** und die dazu passenden Versionen der anderen Produkte:

| Produkt | Versionen |
|---|---|
| AOS Storage, Nutanix Disaster Recovery, DR Protection Domain | ab 6.5 |
| Prism Central | ab pc.2022.6 und die Linie pc.7.x |
| AHV | alle Versionen, die zu AOS ab 6.5 gehören |
| Files, Objects, Flow-Produkte | alle Versionen, die **nach dem Erscheinen von AOS 6.5 (25.07.2022)** veröffentlicht wurden. Die Module haben eigene Versionsnummern, deshalb gilt hier das Datum. |

**AHV** liefert die Werte anders als die übrigen Produkte: Sie stehen nicht direkt in der Antwort, sondern je zugehöriger AOS-Version verschachtelt (`compatibility_config` → `AOS` → Release). Die App ruft AHV deshalb mit `compatible_product=AOS` ab und ordnet die Tabelle über die **AOS-Version des Clusters** zu.

### Auswahl der Tabelle
Die Grenzwerte hängen von der Version ab (zum Beispiel 2000 Volume Groups in AOS 7.5, 4000 in AOS 7.6). Deshalb gilt:

- **Cluster:** die Tabelle der AOS-Release-Linie des Clusters (7.5.1.13 → 7.5), für AHV die dazugehörige AHV-Tabelle.
- **Prism Central:** die Tabelle der PC-Version (`pc.7.6.0.8` → `pc.7.6`) und darin der Abschnitt zur **Größe** (`pc.size`) und Bauart (`pc.scaleOut`: Single Instance oder Scale-out).
- **Fehlt die Tabelle** der exakten Version, wird die **neueste ältere** verwendet und im Ergebnis ausdrücklich genannt („Grenzwerte aus Tabelle … – für diese Version keine eigene“).
- **Nicht zuzuordnen:** Lässt sich zum Beispiel eine Prism-Central-Größe keinem Abschnitt zuordnen, ist der Check „nicht prüfbar“ mit dieser Begründung.

### Checks

Bewertung in Prozent des Grenzwerts: **ok** unter 70 %, **Info** ab 70 %, **Warnung** ab 80 %, **kritisch** ab 100 %. Die Schwellen sind je Check über die Parameter `x_info_from`, `x_warn_from` und `x_crit_from` überschreibbar.

| Check | Vergleich | Quelle |
|---|---|---|
| `lim.ahv.hosts` | Hosts je Cluster | AHV |
| `lim.ahv.vms-per-cluster` | eingeschaltete VMs je Cluster | AHV |
| `lim.ahv.ngt-vms` | VMs mit Nutanix Guest Tools je Cluster | AHV |
| `lim.ahv.vms-per-host` | eingeschaltete VMs je Host (der höchste Host wird genannt) | AHV |
| `lim.aos.containers` | Storage-Container je Cluster (ohne interne) | AOS Storage |
| `lim.aos.volume-groups` | Volume Groups je Cluster | AOS Storage |
| `pc.limits.vms` | VMs, die Prism Central verwaltet | Prism Central |
| `pc.limits.clusters` | registrierte Cluster | Prism Central |
| `pc.limits.nodes` | Nodes aller Cluster | Prism Central |
| `pc.limits.categories` | benutzerdefinierte Kategorien | Prism Central |
| `pc.limits.dr-policy-vms` | VMs je Protection Policy mit Replikation, je nach Art (Async, NearSync, Synchron) | Nutanix DR |

Hinweise:
- Für kleinere Prism-Central-Größen nennt das Portal zwei Cluster-Grenzen (ohne und mit Portfolio-Diensten wie NCM). Bewertet wird die höhere, die andere steht im Ergebnis.
- Bei `pc.limits.dr-policy-vms` folgt die Zuordnung der Replikationsart dem RPO der Policy (0 = synchron, bis 15 Minuten = NearSync, sonst Async). Mehrere Kategorien einer Policy werden addiert, eine VM in zwei Kategorien zählt doppelt.
- Die Prism-Central-Größe liefert die API als Text (`SMALL`, `LARGE`, `EXTRALARGE`). `X-Small` und `X-Large` werden aus den Namen abgeleitet. Passt ein Wert nicht, meldet der Check „Größe … nicht zuzuordnen“ und rät nicht.

## Manueller Upload (ohne Internetzugang)

Einstellungen → Referenzdaten → Konfigurations-Maximums → „Ohne Internetzugang? CSV-Dateien manuell hochladen“.

1. Im Nutanix-Portal Produkt und Version wählen und „Download CSV“ klicken.
2. In der App **„Was ist das für eine Datei?“** (Produkt) und **„Welche Version?“** wählen, die Datei auswählen, hochladen.

Die CSV nennt weder Produkt noch Version, deshalb wählt man beides. Von jedem Produkt können **mehrere Versionen nebeneinander** gespeichert werden (eine Tabelle je Produkt und Version, in der Datenbank der App).

- **Versionsauswahl:** Die Versionen kommen aus den **EOL-Listen** (AOS und Prism Central), aus den Versionen, die das Portal beim letzten Abruf gemeldet hat, und aus den schon geladenen Tabellen. Mit ✓ ist markiert, welche Version schon geladen ist (sie wird ersetzt). Fehlt eine Version, gibt es „Andere Version eingeben“. Ohne geladene EOL-Listen weist die Seite darauf hin.
- **AHV:** AHV hat keine EOL-Liste. Man wählt die **AOS-Version**, zu der die AHV-Version gehört (die Auswahl nennt die Zuordnung, zum Beispiel „AHV-11.2 (AOS 7.6)“). Eine AHV-Tabelle je AOS-Version.
- **Prüfungen:** Die Datei wird wie ein Portal-Download geprüft (Spalten, Pflichteinträge). Eine Prism-Central-Datei als „AOS Storage“ hochzuladen schlägt deshalb mit einer klaren Meldung fehl. Fehler erscheinen auch in der Statusanzeige.
- **Rückfragen:** Nennt der Dateiname eine andere Version als die gewählte („… 7.6.csv“ für 7.5), oder hat die Datei weniger als die Hälfte der Werte der vorhandenen Tabelle, fragt die App vor dem Übernehmen nach.
- **Reihenfolge:** Die zuletzt geladene Tabelle einer Version gilt. Ein späterer Portal-Abgleich ersetzt also einen manuellen Upload derselben Version. Ohne Internetzugang passiert das nicht.
- **Entfernen:** Der Papierkorb je Tabelle löscht sie.

## Aktualisieren

- **Automatisch:** wöchentlich (einstellbar auf täglich oder aus). Der erste Abruf läuft etwa eine Minute nach dem Start. Der Abruf aktualisiert EOL-Listen und Konfigurations-Maximums gemeinsam.
- **Manuell:** Einstellungen → Referenzdaten → „Jetzt aktualisieren“ (EOL-Listen und Konfigurations-Maximums zusammen) oder der Knopf in der Karte der Konfigurations-Maximums (nur diese). Im Review bestehende Health Checks danach mit „Neu bewerten“ aktualisieren.
- **Proxy:** `HTTPS_PROXY` und `NO_PROXY` für den Container setzen, wie bei den EOL-Listen.
- **Ohne Internetzugang:** CSV-Upload für die EOL-Listen und für die Konfigurations-Maximums (siehe oben). Ohne geladene Tabellen sind die Grenzwert-Checks „nicht prüfbar“.
