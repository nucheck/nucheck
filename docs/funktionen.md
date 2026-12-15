# Funktionen

Deutsch · [English](en/funktionen.md)

Diese Seite führt alle Funktionen des Health Checks auf, nach Aufgaben geordnet, und sagt bei jeder, wo man sie ausprobiert. Wer den Health Check noch nicht betreibt, startet mit dem Abschnitt „Ausprobieren“ am Ende. Die Bedienung im Einzelnen steht in der Hilfe der Anwendung, die technischen Hintergründe in den verlinkten Dokumenten.

Eine Funktion mit dem Vermerk „Systemhaus“ gibt es nur im Systemhaus-Modus ([systemhaus.md](systemhaus.md)), einen Vermerk „Lizenz“ brauchen mehr als ein Prism Central und ein Prism Element ([lizenz.md](lizenz.md)).

## Daten sammeln

| Funktion | Was sie leistet |
|---|---|
| Nur lesend | Der Health Check liest über die APIs von Prism Central und Prism Element. Auf Clustern, Hosts und VMs wird nichts verändert. Einzige Ausnahme ist der optionale NCC-Lauf |
| Direkter Zugriff | Der Health Check erreicht das Prism Central selbst (Port 9440) und sammelt Cluster, Hosts, VMs, Speicher, Netzwerk, Datensicherung, Sicherheit und Lizenzen |
| Zertifikat bestätigen | Selbst signierte Zertifikate zeigen ihren Fingerabdruck, den man einmal bestätigt. Alternativ ist eine eigene CA oder die volle Prüfung möglich |
| Verbindung testen | Erreichbarkeit, Zertifikat und Anmeldung werden vor dem ersten Lauf geprüft |
| Cluster ausnehmen | Einzelne Cluster einer Umgebung lassen sich vom Lauf ausnehmen |
| Frischer NCC-Lauf | Auf Wunsch startet der Health Check vorher NCC auf allen Clustern (10 bis 30 Minuten), sonst werden die letzten vorhandenen NCC-Ergebnisse gelesen |
| Fortschritt live | Der Fortschritt eines Laufs ist in der Oberfläche sichtbar, danach öffnet sich das Ergebnis |
| Nichts wird geraten | Fehlt ein Recht oder eine API, erscheint die Prüfung als „nicht prüfbar“, im Reiter „Quellen“ steht der Grund |

## Prüfen

Der Prüfkatalog enthält 211 Prüfungen in 21 Kategorien, alle zweisprachig. Eine Prüfung bewertet nur, was vorhanden und in Benutzung ist: Wer kein Active Directory nutzt, bekommt dazu keinen Befund.

| Bereich | Anzahl | Beispiele |
|---|---|---|
| Kapazität | 13 | CPU- und RAM-Auslastung, Speicher-Reichweite, Überbuchung, Datenreduktion, Latenz |
| Datensicherung | 21 | ungeschützte VMs (auch mit Backup-Nachweis über die Recovery Points der Backup-Software), Aktualität des Backups, fehlende externe Kopie, RPO-Verletzung, alte Wiederherstellungspunkte, Replikation, Recovery Plans, Test-Failover, letzter Job je Recovery Plan |
| Hardware | 8 | Laufwerke, SSD-Abnutzung, IPMI, einheitliche Hardware, Plattform-EOL |
| Lizenzierung | 5 | Verstöße, Support-Status, Cluster ohne Lizenz, Ablauf der Lizenz und Kapazitätsverstöße je Cluster (Konformität, Ablauf je Prism Central und NUS-Belegung durch Files und Objects gehören zu Prism Central) |
| Grenzen | 6 | Konfigurations-Maximums von AHV und AOS |
| Überwachung | 12 | SMTP, Alarm-E-Mails, unquittierte Alarme, Syslog, SNMP, Pulse, fehlgeschlagene Aufgaben |
| NCC | 3 | fehlgeschlagene Prüfungen, Warnungen, Alter des letzten Laufs |
| Netzwerk | 11 | DNS, NTP, Bond-Modi, MTU, LLDP, IP-Pools, Segmentierung |
| Ausfallsicherheit | 15 | Fehlertoleranz, HA-Reservierung, Wiederaufbau-Kapazität, nicht migrierbare VMs |
| Sicherheit | 21 | Lockdown, Standardpasswörter, Zertifikate, Verschlüsselung ruhender Daten, LDAPS, STIG, bekannte Sicherheitslücken |
| Software | 18 | Versionen und Lebenszyklus von AOS, AHV, NCC, Foundation, LCM (je Cluster), Firmware |
| Speicher | 7 | Kompression, Deduplizierung, Replikationsfaktor, NFS-Freigaben |
| VM-Hygiene | 15 | alte Snapshots, Guest Tools, VirtIO, eingehängte ISOs, CPU-Ready, überdimensionierte VMs |
| Prism Central | 56 | Zustand, Dienste, Software, Lizenz, Grenzen, Sicherheit, Datensicherung, Betrieb in acht eigenen Kategorien |

| Funktion | Was sie leistet |
|---|---|
| Referenzdaten von Nutanix | Lebenszyklus (EOL/EOS) und Konfigurations-Maximums lädt der Health Check selbst, optional über einen Proxy, oder man lädt sie als CSV hoch ([reference-data.md](reference-data.md)) |
| Schwellenwerte anpassen | Schwellenwerte und Kritikalität lassen sich überschreiben, je Organisation oder Kunde, Umgebung oder Cluster. Der engste Geltungsbereich gewinnt |
| Einträge von einer Prüfung ausnehmen | Viele Checks mit Einzelergebnissen (VMs, Freigaben, Buckets, Konten, Netze, Regeln und mehr) lassen einzelne Einträge ausnehmen, zum Beispiel „Nutanix Guest Tools (NGT)“ oder „Aktualität der Snapshots“. Im Ergebnis des Checks werden dafür Haken bei den betroffenen Einträgen gesetzt. Eine **Begründung ist Pflicht**. Die Ausnahme gilt für den Cluster bzw. File Server, die Umgebung, den Kunden oder global; Namen dürfen `*` als Platzhalter enthalten. Unter „Ausgenommen“ im Ergebnis sind die Ausnahmen samt Begründung sichtbar und aufhebbar, unter „Parameter & Regeln anpassen“ als Tabelle bearbeitbar. Ausgenommene Einträge zählen weder als Abweichung noch in der Gesamtzahl. Der Bericht führt sie im Kapitel „Ausnahmen von Prüfungen“ mit Begründung auf |
| Katalog ansehen | Der Katalog zeigt jede Prüfung mit Beschreibung, Empfehlung, Quellen und Überschreibungen |
| Lifecycle Manager je Cluster | Quelle der Updates, Auto-Inventory mit Uhrzeit, Auto-Update für NCC und hochgeladene Bundles werden je Cluster gelesen. Was bei einer Dark Site nicht zutrifft (etwa die https-Verbindung bei Direct Upload), wird als „nicht anwendbar“ geführt |
| Zusatzmodule | Flow, Files und Objects lassen sich einzeln lizenzieren. Ihre Prüfungen laufen nur mit Lizenz |

## Ergebnisse und Bewertung

| Funktion | Was sie leistet |
|---|---|
| Neun Status | OK, Verbesserungspotenzial, Handlungsbedarf, Information, nicht anwendbar, nicht prüfbar, manuell prüfen, akzeptiert, deaktiviert |
| Score | Ein Wert von 0 bis 100, gewichtet nach Kritikalität (niedrig 1, mittel 2, hoch 3, kritisch 5), dazu ein Score je Kategorie |
| Nur Gast-VMs | VM-Prüfungen zählen nur Gast-VMs, nicht die Prism-Central-VM, Dateiserver- und Agent-VMs. Die Werte nennen, was gezählt wurde (zum Beispiel „3 kritisch von 10 offenen Alerts“). Ein manuell zu prüfender Check kann einen Hinweis tragen, ohne den Status zu setzen |
| Detailbereich | Ist-Wert, Begründung, betroffene Objekte, Empfehlung und die API-Aufrufe, auf denen das Ergebnis beruht |
| Verlaufsdiagramm | Bei Prüfungen zu CPU, Arbeitsspeicher, Speicherbelegung, Latenz, Datenreduktion, Content Cache, der Last der Prism-Central-VM und einigen VM-Werten zeigt der Detailbereich auf Wunsch die Tageswerte der letzten 30 Tage als Diagramm, mit Schwellenlinien. Die Anzeige ist standardmäßig aus und lässt sich jederzeit ein- und ausblenden |
| Kategorien-Darstellung | Die Balken der Kategorien zeigen entweder eine Ampel nach dem Score oder wie der Hauptbalken die Verteilung der Status |
| Manuell bewerten | Der Status lässt sich selbst setzen und mit einer Notiz begründen |
| Abweichung akzeptieren | Mit Pflicht-Begründung, optional mit Ablaufdatum, wählbar für Umgebung, Cluster oder Organisation (im Systemhaus-Modus Kunde). Die Prüfung zählt danach nicht mehr im Score |
| Prüfung deaktivieren | Eine Prüfung lässt sich für einen Geltungsbereich abschalten. Alle Überschreibungen sind im Katalog sichtbar und dort löschbar |
| Sofort neu bewertet | Änderungen wirken auf bestehende Läufe, ohne neu zu sammeln |

## Vergleich und Verlauf

| Funktion | Was sie leistet |
|---|---|
| Verlauf | Der Score über die Zeit |
| Zwei Läufe vergleichen | Zeigt, welche Ergebnisse sich verbessert oder verschlechtert haben |
| Matrix | Alle Läufe nebeneinander |
| Drift | Zeigt, welche Fakten sich geändert haben. Fakten liegen in stabiler Reihenfolge, eine andere Sortierung der API gilt nicht als Änderung |
| Baseline | Ein Lauf lässt sich als Soll-Stand markieren, die Abweichung davon wird gezeigt |

## Berichte

| Funktion | Was sie leistet |
|---|---|
| PDF | Gestalteter Bericht mit Deckblatt, Übersicht, Befunden und Empfehlungen |
| Markdown | Derselbe Inhalt zur Weiterverarbeitung |
| Umfang wählen | Gesamte Umgebung oder nur ein System (Prism Central oder ein Cluster) mit eigenem Score |
| Nach System gliedern | Befunde je Prism Central und Cluster in eigenen Abschnitten |
| Änderungen seit dem letzten Lauf | Ein eigenes Kapitel vergleicht mit dem vorherigen Health Check |
| Branding | Logo, Herausgeber, Fußzeile und Akzentfarbe, im Systemhaus-Modus zusätzlich ein Logo je Kunde |
| Zweisprachig | Der Bericht folgt der Sprache der Oberfläche, auch die Ist-Werte |

## Collector

Der Collector ist ein eigener, kleiner Container für Umgebungen, die der Health Check nicht direkt erreicht ([deployment.md](deployment.md)).

| Funktion | Was sie leistet |
|---|---|
| Einmalig | Der Kunde startet den Collector mit dem Import-Schlüssel, sammelt und schickt eine verschlüsselte Datei, die das Systemhaus importiert |
| Dauerbetrieb | Der Collector sammelt nach Zeitplan (Standard vierteljährlich) und liefert selbstständig an die Zentrale |
| Nur ausgehend | Beim Kunden muss nichts von außen erreichbar sein |
| Verbindungscode | Die Registrierung geschieht mit einem Code, der einmal gilt und nach 7 Tagen abläuft. Vor dem Bestätigen sieht der Kunde, wohin geliefert wird |
| Pausieren und abmelden | Der Kunde kann den Versand jederzeit anhalten und sich abmelden, die Seite „Datenverarbeitung“ erklärt das ohne Anmeldung |
| Puffer | Ist die Zentrale nicht erreichbar, bleiben die letzten 4 Lieferungen erhalten und gehen später nach |
| Wiederholung | Fehlgeschlagene Lieferungen werden mit wachsender Pause (1 Minute bis 6 Stunden) wiederholt |
| Lebenszeichen | Der Collector meldet sich täglich und bei Änderungen, höchstens alle 5 Minuten. Die Zentrale zeigt offline und überfällig |
| Inhaltsverzeichnis | Der Kunde sieht je Lieferung, was geliefert wurde, ohne Passwörter |
| Update-Hinweis | Verlangt die Zentrale eine neuere Version, zeigt der Collector „Update nötig“. Eine neuere veröffentlichte Version meldet der Collector selbst (fragt bei jeder Anmeldung GitHub) als Popup; Fußzeile „Nach Updates prüfen“ |
| Gehärteter Container | Unprivilegierter Benutzer, schreibgeschütztes Dateisystem, keine zusätzlichen Rechte |

## Systemhaus

| Funktion | Was sie leistet |
|---|---|
| Mehrere Kunden | Eine Instanz verwaltet beliebig viele Kunden mit eigenen Umgebungen (Lizenz Systemhaus) |
| Drei Wege zu den Daten | Direkter Zugriff, Collector einmalig, Collector im Dauerbetrieb |
| Empfang für Collectors | Ein eigener Listener bedient nur den Pfad zur Anlieferung, ohne Oberfläche und Cookies |
| Zuordnung | Lieferungen landen in der passenden Umgebung, bei Konflikt wartet die Lieferung auf eine Entscheidung (nach 30 Tagen automatisch verworfen) |
| Zustände | Überfällig, offline, pausiert und gesperrt je Collector in einer Liste |
| Sperren und löschen | Collectors lassen sich sperren und löschen, der Kunde sieht den Grund |
| Schlüsselwechsel | Die Zentrale wechselt ihre Schlüssel mit 90 Tagen Übergang, auf Wunsch sofort. Je Collector steht, ob er die aktuellen nutzt |
| Aufbewahrung je Kunde | Rohdaten werden nach 12 Monaten gelöscht, die Frist ist je Kunde einstellbar. Ein Kunde lässt sich samt aller Daten löschen |
| Audit-Protokoll | Löschungen werden vermerkt, ohne Inhalte aufzubewahren |

## Lizenz und Umfang

| Funktion | Was sie leistet |
|---|---|
| Ohne Lizenz | Ein Prism Central und ein Prism Element, mit allen Prüfungen dafür |
| Mit Lizenz | Anzahl in Schritten von 1, Module einzeln |
| Offline geprüft | Die Lizenz ist signiert und wird ohne Verbindung zum Hersteller geprüft |
| Mehr Cluster als erlaubt | Man wählt, welche Cluster überwacht werden |
| Ablauf | Ergebnisse bleiben lesbar, neue Läufe starten erst wieder im erlaubten Umfang, es wird nichts gelöscht |

## Sicherheit und Datenschutz

| Funktion | Was sie leistet |
|---|---|
| Keine Telemetrie | Der Hersteller erhält keine Daten |
| Update-Hinweis | Neuere Version wird angezeigt (einmal täglich öffentliche Liste, ohne Angaben zur Installation), abschaltbar in der Oberfläche (Health Check und Collector) oder mit `HC_UPDATE_CHECK=off` |
| Verschlüsselt gespeichert | Ergebnisse, Rohdaten, NCC-Ausgaben und importierte Dateien liegen verschlüsselt vor, ein falscher Schlüssel verhindert den Start statt Daten zu beschädigen |
| Ende-zu-Ende | Jede Lieferung ist signiert und für die Zentrale verschlüsselt, ein Proxy sieht nur Chiffretext |
| Passwörter | Benutzer-Passwörter werden nur als Hash gespeichert, Zugangsdaten zu Prism Central verschlüsselt |
| Anmeldung | Sitzungen laufen 12 Stunden, mit Schutz vor fremden Anfragen. Rollen: Betrachter, Berater, Administrator |
| TLS | Die Oberfläche läuft mit TLS 1.2 oder höher, standardmäßig mit eigenem Zertifikat, hinter einem Reverse Proxy auch ohne |
| Geheimnisse ausblenden | Felder wie Passwort, Token und Schlüssel werden in gesammelten Daten durch Sternchen ersetzt |
| Gehärtete Container | Distroless, unprivilegiert, ohne zusätzliche Rechte |
| Lieferkette | Regelmäßige Prüfung der Abhängigkeiten und der veröffentlichten Images auf bekannte Sicherheitslücken |

## Betrieb

| Funktion | Was sie leistet |
|---|---|
| Zwei Sprachen | Oberfläche, Hilfe, Bericht, Meldungen und Doku auf Deutsch und Englisch |
| Hell und Dunkel | Das Farbschema ist wählbar |
| Hilfe in der Anwendung | Getrennt für Systemhaus und Kundenumgebung |
| Installierte Version | Seitenleiste unten links, Einstellungen „Über“ und Fußzeile des Collectors |
| Images für beide Plattformen | amd64 und arm64 |
| Ein Volume | Alle Daten liegen in einem Verzeichnis, die Sicherung besteht aus dem Verzeichnis und dem Hauptschlüssel ([betrieb.md](betrieb.md)) |
## Besonderheiten im Detail

Drei Bausteine, die den Health Check von einem Skript mit Checkliste unterscheiden.

### Referenzdaten: EOL, EOM und Konfigurations-Maximums

Ob eine Version noch gewartet wird oder ein Cluster an seine Grenzen stößt, steht nicht im Cluster, sondern beim Hersteller. Der Health Check holt diese Angaben **selbst und regelmäßig** aus dem Nutanix-Support-Portal, ohne Login und ohne dass jemand Listen pflegen muss.

* **Lebenszyklus (EOL, EOM, EOSL):** Sieben Listen (AOS, Prism Central, Hardware-Plattformen, Files, Objects, Move, Flow Network Controller) werden wöchentlich geladen, einstellbar täglich oder aus. Der erste Abruf läuft kurz nach dem Start.
* **Konfigurations-Maximums:** Für elf Produkte und alle Versionen ab AOS 6.5 (Plattform und Module) werden die Grenzwerte geladen, einschließlich der AHV-Tabellen je AOS-Version. Die Werte wurden mit den CSV-Downloads des Portals abgeglichen und sind identisch.
* **Die passende Tabelle:** Ein Cluster wird mit der Tabelle seiner AOS-Linie verglichen, ein Prism Central mit der Tabelle seiner Version und darin mit seiner Größe und Bauart (Single Instance oder Scale-out). Fehlt die exakte Version, gilt die neueste ältere, und das Ergebnis sagt es ausdrücklich.
* **Streng geprüft:** Jede Antwort wird kontrolliert. Fehlen Pflichteinträge, ist kein Datum lesbar oder bricht eine Tabelle auf weniger als die Hälfte ein, wird sie **nicht übernommen**. Die alten Daten bleiben in Gebrauch, der Fehler wird gemeldet. Ein Fehler bei einem Produkt betrifft die anderen nicht.
* **Ehrlich bei Problemen:** Die Seite „Referenzdaten“ zeigt je Quelle den Zustand, bei einem Fehler Ursache, Zeitpunkt des letzten Erfolgs und einen Diagnoseblock zum Weitergeben. Betroffene Prüfungen werden „nicht prüfbar“, nie fälschlich „in Ordnung“.
* **Auch ohne Internet:** Die Daten lassen sich als CSV-Dateien hochladen, je Produkt und Version, mit Plausibilitätsprüfung und Rückfrage bei Auffälligkeiten.
* **Bewertung:** Überschrittenes Support-Ende ist Handlungsbedarf, erreichtes Wartungsende Verbesserungspotenzial. Bei Hardware wird das Modell, wenn nötig die Prozessorgeneration, mit der Liste abgeglichen. Grenzwerte werden in Prozent bewertet (Info ab 70, Warnung ab 80, kritisch ab 100), die Schwellen lassen sich je Prüfung ändern.

Einzelheiten: [lifecycle-data.md](lifecycle-data.md) und [reference-data.md](reference-data.md).

### Registrierung der Collectors

Ein neuer Collector soll sich ohne Vorarbeit beim Kunden und ohne offene Ports registrieren lassen, und die Zentrale soll jedem Collector einzeln vertrauen oder das Vertrauen entziehen können.

* **Verbindungscode statt Zugangsdaten:** Das Systemhaus legt den Collector an und gibt dem Kunden **einen** Code. Er enthält die Adresse der Zentrale, deren öffentliche Schlüssel, ein Einmal-Token und das Ablaufdatum. Die Zentrale speichert nur den Hash des Tokens, der Code wird einmal angezeigt, gilt einmal und läuft nach 7 Tagen ab.
* **Der Kunde sieht, wohin:** Vor dem Bestätigen zeigt der Collector die Zieladresse an. Erst dann registriert er sich.
* **Eigener Schlüssel je Collector:** Der Collector erzeugt sein Schlüsselpaar selbst, der private Teil verlässt ihn nie. Die Zentrale kennt nur den öffentlichen Teil.
* **Beide Seiten beweisen sich:** Die Zentrale antwortet mit einer signierten Quittung. Der Collector prüft sie mit dem Schlüssel aus dem Verbindungscode, ein Mittelsmann kann eine Registrierung nicht vortäuschen. Jede weitere Anfrage des Collectors ist signiert.
* **Kein Hinweis für Angreifer:** Ein unbekanntes, abgelaufenes, benutztes oder gesperrtes Token sieht von außen gleich aus.
* **Verwalten statt vertrauen:** Die Zentrale kann Collectors sperren und löschen, der Kunde pausiert und meldet sich selbst ab. Lebenszeichen zeigen, wer offline oder überfällig ist.
* **Schlüsselwechsel ohne Besuch beim Kunden:** Die Zentrale kann ihre Schlüssel erneuern. Collectors folgen der signierten Kette selbst, die alten Schlüssel bleiben 90 Tage gültig. Wer die Schlüssel offengelegt glaubt, erzwingt den sofortigen Wechsel.

Einzelheiten: Abschnitte 2, 3 und 7 in [schnittstelle-ingest.md](schnittstelle-ingest.md).

### Datenübergabe und Verschlüsselung

Die Daten eines Kunden sind sensibel, der Weg zum Systemhaus führt über Netze und Proxys, denen man nicht trauen muss.

```text
Prism Central  →  Collector  →  Zentrale  →  Datenbank
   (lesend)    verschlüsselt   prüft, öffnet,  neu verschlüsselt
               und signiert    speichert       mit dem Hauptschlüssel
```

* **Ende-zu-Ende:** Jede Lieferung wird auf dem Collector für den Schlüssel der Zentrale verschlüsselt. Ein Proxy, ein Log oder ein Backup sieht nur Chiffretext, die Datei lässt sich auch per E-Mail oder Datenträger übergeben.
* **Signiert und nicht wiederholbar:** Lieferungen tragen eine Signatur über Kennung, laufende Nummer, Zeit, Prüfsumme und Länge. Die Zentrale prüft sie, bevor sie den Inhalt anfasst. Wiedereinspielen, Verändern und Unterschieben fallen auf.
* **Die Datei bestimmt nichts:** Welchem Kunden eine Lieferung gehört, ergibt sich aus dem Collector, nie aus dem Inhalt der Datei. Gehört ein Cluster schon einem anderen Kunden, wird die Lieferung angehalten.
* **Nichts geht verloren:** Der Collector puffert Lieferungen und wiederholt sie mit wachsender Pause. Quittungen sind signiert, ein „angekommen“ lässt sich nicht vortäuschen.
* **Auch in Ruhe verschlüsselt:** Die Zentrale speichert alles neu verschlüsselt, jeder Wert ist an Lauf und Feld gebunden und lässt sich nicht an andere Stelle kopieren. Auch der Collector verschlüsselt seinen Zustand mit einem Schlüssel von außen. Ein falscher Schlüssel verhindert den Start, statt Daten zu beschädigen.
* **Geheimnisse bleiben draußen:** Passwörter, Tokens und Schlüssel werden vor dem Speichern und Liefern geschwärzt. Zugangsdaten zu Prism Central liegen nur verschlüsselt im Collector.
* **Ehrliche Grenzen:** Der Hauptschlüssel lässt sich nicht rotieren, ein Mittelsmann sieht Größe und Zeitpunkte, und wer den Hauptschlüssel verliert, verliert die Daten. Das steht offen in der Doku.

Einzelheiten zur Schnittstelle: [schnittstelle-ingest.md](schnittstelle-ingest.md).

## Ausprobieren

1. Die Dateien `docker-compose.yml` und `.env.example` aus dem Projekt `nucheck` auf GitHub holen und wie im [Schnellstart](../README.md#schnellstart) starten.
2. Oberfläche unter `https://localhost:8443` öffnen und anmelden. Die Hilfe erklärt jeden Schritt.
3. Unter „Umgebungen“ ein Prism Central eintragen, die Verbindung testen und einen Lauf starten. Das Prism-Central-Konto braucht nur Leserechte ([prism-central-rolle.md](prism-central-rolle.md)).
4. Ohne eigene Umgebung lassen sich Oberfläche, Katalog, Hilfe und Einstellungen trotzdem ansehen. Der Katalog zeigt alle 211 Prüfungen mit Beschreibung und Empfehlung.
5. Den Collector gibt es als zweites Image ([deployment.md](deployment.md)). Der Systemhaus-Modus braucht eine Lizenz ([systemhaus.md](systemhaus.md)).
