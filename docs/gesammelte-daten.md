# Was der Health Check sammelt

Deutsch · [English](en/gesammelte-daten.md)

Diese Seite beschreibt für Kunden und Datenschutzverantwortliche, was gelesen, was an das Systemhaus geliefert und was nie gesammelt wird. Sie gilt für den Collector (Einmal- und Dauerbetrieb) und für den direkten Zugriff des Health Checks auf Prism Central.

## Grundsatz

- Es wird **ausschließlich gelesen**. Auf Clustern, Hosts und VMs wird nichts geändert. Die einzige Ausnahme ist der **optionale NCC-Lauf**, der auf Wunsch eine Prüfung auf dem Cluster startet.
- Gesammelt werden **Konfigurations- und Zustandsdaten** der Nutanix-Umgebung, **keine Inhalte** von VMs (keine Dateien, keine Datenbanken, keine Mails).
- Passwörter, Tokens und Schlüssel werden **nicht** gespeichert oder geliefert. Antworten werden vor dem Ablegen von Geheimnissen bereinigt (Felder mit `password`, `secret`, `token`, `key` u. ä. werden durch `***` ersetzt).

## Welche Daten gelesen werden

Über die API von Prism Central (v4, v3, v2 und v1 über den Proxy) werden diese Bereiche gelesen:

| Bereich | Beispiele |
|---|---|
| Cluster | Name, AOS-Version, Hypervisor, Anzahl Knoten, Redundanz, Zeitzone, Update-Stand |
| Hosts und Hardware | Hostnamen, Modell, Firmware, Status, Wartungszustand, Laufwerke, NICs |
| Speicher | Storage-Container (Namen, Kapazität, Kompression, Deduplizierung, Verschlüsselung), Auslastung |
| Verläufe | Tageswerte der letzten 30 Tage für CPU, Arbeitsspeicher, Speicherbelegung, Latenz, Datenreduktion und Content Cache je Cluster, für die Last der Prism-Central-VM sowie für die auffälligsten VMs (je Kennzahl bis zu 20 je Cluster). Es sind reine Zahlenreihen ohne Namen |
| Netzwerk | Subnetze, VLANs, vSwitches, Bond-Modi |
| VMs | **Name**, vCPU, Arbeitsspeicher, Betriebssystem laut Gast-Tools, Energiezustand, Kategorien, Schutzrichtlinie, Replikationsstatus |
| Datensicherung | Schutzrichtlinien, Recovery Plans, Snapshots (Alter, Anzahl), Replikation, Zeitpunkt und Anzahl der Recovery Points einer Backup-Software je VM |
| Sicherheit und Betrieb | Benutzerverwaltung (siehe unten), Verzeichnisdienste (Name, URL, LDAPS ja/nein), SNMP (aktiv, v3, Anzahl Benutzer), SMTP-Status, Pulse, SSH-Schlüssel (**Anzahl**, nicht die Schlüssel), Härtungs-Einstellungen (SCMA), Zertifikate (Ablauf) |
| Lizenz und Lebenszyklus | Lizenzstand (Lizenzen mit Art, Menge und Ablauf, Zuordnung der Lizenzen zu den Clustern, Verstöße und Durchsetzungsstufe laut Nutanix), Produktversionen, Ablaufdaten, LCM-Einstellungen je Cluster (automatisches Inventory mit Uhrzeit, automatisches NCC-Update, Quelle der Updates), hochgeladene Update-Bundles (Name, Typ, Größe, Datum) |
| Betriebsereignisse | Aufgaben (Tasks) der letzten Zeit, Einstellungen für Alarm-E-Mails, Ergebnisse von NCC-Prüfungen |
| Nutanix Objects (nur mit Modul Objects und Platz in der Lizenz) | Object Stores (Name, Version, Zustand, Worker-VMs mit CPU- und Speicherlast, Storage Backends mit Kapazität, Zertifikat mit Aussteller und Ablaufdatum, Update-Stand), Buckets (**Name**, Versionierung, Object Lock, CORS, statische Website, NFS-Zugriff, Belegung, Replikation mit Ziel und Rückstand), Alarme. Der Besitzer eines Buckets wird nicht übernommen |
| Nutanix Files (nur mit Modul Files und Platz in der Lizenz) | File Server (Name, Version, Größe, FSVMs mit CPU- und Speicherlast, Update-Stand), Freigaben (**Name**, Protokoll, Limit, Belegung, Dateianzahl, Snapshots, Eigenschaften wie Verschlüsselung, WORM, Squash), Quotas (Art und Limit, ohne Namen), Verzeichnisdienst (Domäne, Domain Controller), DNS-Einträge, Replikation, Antivirus, Smart Tiering (Profil mit Zielart, Aufbewahrung und Zertifikatsprüfung sowie Konfiguration mit Abkühlzeit, Mindestgröße, Zeitfenstern und erfassten Freigaben; ohne Schlüssel und Adresse des Ziels), Alarme. Namen von Benutzern, Gruppen und Dienstkonten werden nicht übernommen |

## Personenbezogene Daten

Der Health Check zielt auf Technik, einzelne Felder können aber Personenbezug haben:

- **Benutzerkonten** in Prism Central: Benutzername, Typ (lokal, LDAP, SAML), Status, letzte Anmeldung, Anlagedatum. Keine Passwörter.
- **Namen** von VMs, Hosts, Clustern, Subnetzen, Kategorien, File Servern, Object Stores und Freigaben sowie Buckets. Sie sind frei vergeben und können zum Beispiel Personen- oder Kundennamen enthalten.
- **Adressen** (IP, Hostnamen) von Prism Central, Hosts und Diensten.
- **E-Mail-Adressen** in Alarm-Einstellungen können in den Rohdaten stehen.

Wird das für den Zweck nicht gebraucht, empfiehlt sich: sprechende Namen vorher prüfen oder einen Benutzer ohne Zugriff auf Bereiche verwenden, die nicht geliefert werden sollen. Fehlende Rechte führen nur dazu, dass der betroffene Check als „nicht prüfbar“ erscheint.

## Was die Lieferung enthält

Eine Lieferung ist **eine verschlüsselte Datei** mit:

- **Fakten**: die normalisierten Werte, auf die die Prüfungen zugreifen (Schema: [../catalog/facts-schema.md](../catalog/facts-schema.md)),
- **Herkunft und Abdeckung**: aus welcher API-Quelle und Version ein Wert stammt, welche Bereiche nicht lesbar waren,
- **Rohdaten**: die bereinigten API-Antworten (Geheimnisse durch `***` ersetzt),
- ein **Inhaltsverzeichnis** (Zeitpunkt, Cluster, Dauer, Anzahl Fehler).

Die Datei ist für den Schlüssel des Systemhauses verschlüsselt. Auf dem Weg und in Zwischenspeichern (Proxy, Logs) ist nichts lesbar. Der Collector zeigt dem Kunden das Inhaltsverzeichnis jeder Lieferung.

## Was nie geliefert wird

- Zugangsdaten zu Prism Central (stehen nur verschlüsselt im Collector),
- Schlüssel, Tokens, Passwörter aus den API-Antworten,
- Inhalte von VMs und Datenträgern,
- Daten von Systemen außerhalb der konfigurierten Prism-Central-Umgebung.

## Wohin die Daten gehen

- **Einmal-Collector:** Der Kunde lädt die Datei herunter und übergibt sie selbst.
- **Dauer-Collector:** Der Collector liefert automatisch nach Zeitplan (Standard vierteljährlich) an die Adresse aus dem Verbindungscode. Sie steht dem Kunden **vor der Registrierung** angezeigt. Der Kunde kann den Versand jederzeit **pausieren** und sich **abmelden**.
- Beim Systemhaus werden Fakten und Rohdaten **verschlüsselt** gespeichert (Schlüssel nur beim Betreiber). Rohdaten werden nach **12 Monaten** automatisch gelöscht, Bewertung und Bericht bleiben. Beim Löschen eines Kunden verschwinden auch Rohdaten und Lieferungen. Details: [betrieb.md](betrieb.md), „Aufbewahrung und Löschen“.
- **Der Hersteller der Software erhält keine Daten.** Es gibt keine Telemetrie. Der Health Check ruft öffentliche Referenzdaten (Lebenszyklus-Listen und Konfigurations-Maximums) von Nutanix-Seiten ab und lädt nichts über Kunden hoch.
- **Update-Hinweis:** Der Health Check fragt einmal täglich die öffentliche Liste der Veröffentlichungen (GitHub, Projekt `nucheck/nucheck`) nach der neuesten Version. Die Anfrage enthält keine Angaben zur Installation (keine Version, keine Kennung); die Gegenseite sieht nur die Adresse des Servers oder des Proxys. Der Dauer-Collector fragt selbst bei GitHub, bei jeder Anmeldung und einmal täglich, und zeigt eine neuere Version als Popup; die Zentrale spielt dabei keine Rolle. Fehler bleiben still (Anzeige unter Einstellungen → Über). Abschalten: Haken „Nach neuen Versionen fragen“ in der Oberfläche (Health Check: Einstellungen → Über, Administrator; Collector: Fußzeile „Nach Updates prüfen“) oder `HC_UPDATE_CHECK=off`.

## Rechte in Prism Central

Welche Rolle der Benutzer braucht: [prism-central-rolle.md](prism-central-rolle.md).
