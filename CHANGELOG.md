# Änderungen

Deutsch · [English](CHANGELOG.en.md)

Die Änderungen je Version, die neueste zuerst. Sie entsprechen den Texten der Release-Seiten.

## 0.1.17

**Behoben**
- Statistik-Abfragen am Prism Central: Der Prism Central begrenzt Anfragen und beantwortet schwere Statistik-Abfragen teils nach etwa 30 Sekunden mit einem Fehler oder einer leeren Antwort. Folge waren „nicht prüfbar“ bei CPU-, RAM-, Speicher-Auslastung, Latenz, Speicher-Reichweite, RAM-Reserve, CPU Ready und der Last der Prism-Central-VM. Statistik-Abfragen laufen jetzt nacheinander, die VM-Statistik wird je Messwert abgefragt, und eine leere Antwort ohne Daten wird wiederholt. Fehlt ein einzelner Messwert, bleiben die übrigen erhalten.
- Last der Prism-Central-VM (CPU, Arbeitsspeicher, Speicher): Fehlen die Messwerte, steht „Wert nicht verfügbar“ statt einer Skript-Fehlermeldung.
- Doppelte VLAN-Subnetze: Dieselbe VLAN-ID einmal verwaltet (mit IP-Adressverwaltung) und einmal unverwaltet gilt nicht mehr als doppelt. Gemeldet werden zwei oder mehr verwaltete oder zwei oder mehr unverwaltete Subnetze mit derselben VLAN-ID auf demselben vSwitch; der Befund nennt die Art.

**Geändert**
- Reiter „Quellen“: Fehlermeldungen der API-Abfragen werden vollständig gespeichert (bisher nach 200 Zeichen gekürzt) und lassen sich über den Pfeil neben der Meldung aufklappen.

**Hinweise**
- Der Lauf dauert bei großen Umgebungen etwas länger, weil die Statistik-Abfragen nicht mehr gleichzeitig laufen.

## 0.1.16

**Neu**
- Files, Smart Tiering: zwei neue Prüfungen. „Tiering-Ziel ohne Zertifikatsprüfung“ meldet Ziele, bei denen die Prüfung des Zertifikats ausgeschaltet ist. „Freigaben ohne Tiering“ zeigt Freigaben, die nicht in der Tiering-Konfiguration stehen (Information). Schlüssel und Adresse des Ziels werden nicht gesammelt.
- Neues Modul **Objects**: Der Health Check wertet Nutanix-Objects-Stores aus (Zustand, Worker-VMs und deren Last, Update, Zertifikat, Storage Backend, Buckets mit Versionierung, Replikation, statischer Website, CORS, NFS-Zugriff und Object Lock). 22 Prüfungen in vier Kategorien (mit Wartungs- und Supportende nach der EOL-Liste und der Anzahl der Buckets gegen die Konfigurations-Maximums der Version des Object Stores); die Prüfungen je Bucket lassen sich je Bucket ausnehmen. Jeder Object Store zählt einmal gegen die Lizenz (Modul Objects und Anzahl). Der Benutzer in Prism Central braucht zusätzlich zu Prism Viewer die Rolle Objects Viewer; fehlt sie, warnt der Verbindungstest. Das Zertifikat wird direkt am Object Store gelesen, er muss vom Rechner des Health Checks oder Collectors erreichbar sein.
- Lizenzprüfung je Cluster: drei neue Prüfungen zeigen, welcher Cluster ohne Lizenz läuft, welche zugewiesene Lizenz abgelaufen ist oder bald abläuft und ob die Lizenzmenge den Cluster abdeckt (Kapazitätsverstoß laut Nutanix). Grundlage ist die Lizenzzuordnung je Cluster am Prism Central. Dazu kommt eine Prüfung der NUS-Lizenz: Die belegte Kapazität von Files und Objects zusammen wird mit den lizenzierten TiB verglichen (ab 90 % Warnung, darüber Lizenzverstoß), zusammen mit der Meldung von Nutanix.

**Behoben**
- Konfigurations-Maximums für Files und Objects: Die Tabelle wird nach der genauen Version gewählt (die Tabelle „5.3.1“ für 5.3.1.2 statt der Tabelle „5.3“); fehlt eine Tabelle der Version, nennt der Check die ersatzweise genutzte.
- Files, Prüfungen „Freigaben je File Server“ und „Verbindungen je FSVM“: Die Grenzwerte der Tabelle hängen von der Größe der FSVMs (vCPUs und Arbeitsspeicher) und der Art der Freigabe ab. Die Prüfungen wählten bisher irgendeinen passenden Wert, von Lauf zu Lauf einen anderen. Jetzt gilt der Grenzwert der Größe der FSVMs, bei Standardfreigaben als Summe der FSVMs, bei verteilten Freigaben der Grenzwert je File Server.
- Lizenzliste: Meldet die Lizenz-API von Prism Central keine Lizenz, obwohl welche eingespielt sind, liest der Collector sie aus der Lizenzanzeige des Prism Central. Die Prüfung des Lizenzablaufs am Prism Central war dadurch in solchen Umgebungen „nicht prüfbar“.
- Recovery-Plan-Jobs: Liefert Prism Central die Jobs nur über die v4-Schnittstelle, zählte ein erfolgreicher Test-Failover nicht, weil sie den Erfolg als „SUCCEEDED“ meldet statt als „COMPLETED“. Beide Schreibweisen gelten jetzt als Erfolg.

**Geändert**
- Referenzdaten: Bei den EOL/EOS-Listen tragen Files und Objects nicht mehr den Hinweis „für spätere Module“, denn die Prüfungen beider Module werten die Listen aus. Im Auswahlfeld der Konfigurations-Maximums heißt die Gruppe „Zusatzmodule“ statt „Module (für später)“. Move und Flow Network Controller behalten den Hinweis, solange keine Prüfung die Liste nutzt.
- Files, Prüfung „Tiering-Ziel erreichbar“: Sie heißt jetzt „Tiering-Dienst erreichbar“. Sie prüft den Partner-Server, also den Tiering-Dienst des File Servers, und nicht den Objektspeicher als Ziel; Titel, Beschreibung und Empfehlung sagen das.
- Die manuelle Prüfung „Unveränderliche Snapshots (WORM)“ entfällt: WORM lässt sich an Recovery Points der Schutzrichtlinien nicht einschalten, die Prüfung hatte keine Daten, die sie bewerten konnte.
- Dokumentation: Für Files wird zusätzlich zu Prism Viewer die Rolle Files Viewer empfohlen (nicht zwingend); Objects braucht zusätzlich die Rolle Objects Viewer.

**Hinweise**
- Object Stores sammelt erst ein Collector ab dieser Version; ältere Collectors liefern weiter, ohne Object Stores.
- Lizenzen mit dem Modul Objects nennen eine Anzahl der Object Stores; ohne Anzahl hat das Modul keinen Platz (die Systemhaus-Lizenz ist unbegrenzt). Eine Zentrale vor dieser Version wertet sie nicht aus.

## 0.1.15

**Neu**
- Lizenz, unbegrenzte Anzahlen: Eine Kundenlizenz kann die Anzahl der Prism Centrals, der Prism Elements und der File Server jeweils einzeln als „unbegrenzt“ nennen. Die Zentrale wertet sie ohne Begrenzung aus; die Anzeige unter Einstellungen → Lizenz und beim Anlegen einer Umgebung zeigt „unbegrenzt“.

**Hinweise**
- Eine Zentrale vor dieser Version liest eine unbegrenzte Anzahl als Umfang ohne Lizenz (ein Prism Central, ein Prism Element) und bei Files als keinen Platz. Lizenzen mit unbegrenzten Anzahlen setzen deshalb zuerst die Zentrale auf diese Version.

## 0.1.14

**Neu**
- Collector, Update-Prüfung: Eine neuere Version erscheint als Popup „Neue Version verfügbar“, einmal je Anmeldung und Version. Der Collector prüft bei jeder Anmeldung und weiter einmal täglich selbst bei der öffentlichen Liste der Veröffentlichungen (GitHub), ohne Angaben zur Installation.
- Collector, „Nach Updates prüfen“: Die Fußzeile führt (nach der Anmeldung) zu einem Dialog, der sofort nach einer neuen Version fragt und die letzte Prüfung zeigt. Dort lässt sich die Prüfung auch ein- und ausschalten.
- Collector-Versionen (Systemhaus): Die neue Seite „Collector-Versionen“ zeigt je Kunde die Version jedes Collectors und ob sie älter ist als die Zentrale. Filter nach Kunde, Version und Stand, Suche, „CSV“ und „Kopieren“ (mit Ansprechpartner) zum Anschreiben der Kunden.
- Ältere Collectors: Der Health Check einer Lieferung eines älteren Collectors zeigt den Hinweis „Älterer Collector“ mit dem, was fehlt (Nutanix Files, Backup-Nachweis je VM, Verlaufsdiagramme). Prüfungen, deren Daten der Collector noch nicht liefert, stehen als „nicht prüfbar“ mit „Vom Collector nicht geliefert (Collector v0.1.12, nötig ab v0.1.13)“ statt als „nicht anwendbar“.
- Collector, Lieferungen: Die Kurzzeile zählt die gesammelten Systeme („1× Prism Central, 3× Prism Element, 1× Files“). Im aufgeklappten Inhaltsverzeichnis steht bei Files die Version, der Hinweis NUS und die Anzahl der File-Server-VMs („Files 5.4.0.1 · NUS · 1 FSVM“), analog zu Version, Hypervisor und Knoten bei Prism Element.

**Geändert**
- Der Collector bekommt die neueste Version nicht mehr von der Zentrale, sondern fragt selbst. Die Update-Karte und der blaue Hinweis auf der Startseite entfallen. „Update nötig“ (Mindestversion der Zentrale) bleibt unverändert.
- Anzeige „1 Node“ statt „1 Nodes“.

**Hinweise**
- Ältere Collector-Versionen liefern weiter an eine neuere Zentrale; es fehlt nur, was erst eine neuere Version sammelt. Empfohlen ist, den Collector automatisch aktuell zu halten (Anleitung im Betriebshandbuch des Collectors).
- `HC_UPDATE_CHECK=off` schaltet die Prüfung des Collectors weiterhin fest ab. Der Health Check (Zentrale) ist unverändert.

## 0.1.13

**Neu**
- Nutanix Files (Modul „files“): Der File Server wird als eigenes System geprüft, mit 42 Prüfungen zu Zustand (FSVMs, Alarme, DNS, Version und Support-Ende, Partner-Server), Datensicherung (Snapshots, Replikation, Vorherige Versionen), Sicherheit (Virenscan, Ransomware-Schutz, NFS- und SMB-Einstellungen, Berechtigungen, WORM, Verzeichnisdienst) und Kapazität (Füllstand, Quotas, Freigaben, Latenz). Die File Server einer Umgebung werden entdeckt und lassen sich einzeln ein- und ausschalten. Auch der Collector sammelt sie mit, die Zentrale setzt die Lizenz beim Import durch. Ergebnisansicht, Export und Bericht führen den File Server als eigenes System (eigene Tabelle im Bericht).
- Lizenz: Das Modul „files“ braucht zusätzlich eine Anzahl lizenzierter File Server; die Systemhaus-Lizenz enthält das Modul ohne Begrenzung. Bei Überschreitung bleibt der älteste File Server aktiv.
- Ausnahmen für Einzelergebnisse: Bei 60 Prüfungen mit mehreren Ergebnissen (VMs, Freigaben, Konten, Netze, Regeln, CVEs und mehr) lassen sich einzelne Einträge von der Prüfung ausnehmen, im Ergebnis per Häkchen oder im Fenster „Parameter & Regeln anpassen“ als Tabelle. Eine Begründung ist Pflicht. Die Ausnahme gilt für den Cluster bzw. File Server, die Umgebung, den Kunden oder global. Ausgenommene Einträge zählen weder als Abweichung noch in der Gesamtzahl, sind im Ergebnis unter „Ausgenommen“ sichtbar (mit Begründung, aufhebbar) und stehen im Bericht im Kapitel „Ausnahmen von Prüfungen“.
- Backup-Nachweis: Recovery Points einer Backup-Software (Name „third_party_backup_snapshot_…“) gelten je VM als Nachweis eines Backups. Neu ist die Prüfung „Aktualität des Backups (Backup-Software)“ mit Grenze von 8 Tagen (einstellbar); bewertet werden nur Gast-VMs. VMs mit Backup zählen bei „VMs ohne jeden Schutz“ und „VMs ohne Kopie außerhalb des Clusters“ als geschützt.
- Listen betroffener Objekte zeigen zunächst fünf Einträge; „Alle anzeigen“ öffnet die ganze Liste zum Scrollen.
- Texte der Prüfungen von Files nennen das Ergebnis als Satz („3 von 3 FSVMs eingeschaltet“) statt „0 von 3“.

**Geändert**
- „VMs ohne jeden Schutz“ und „VMs ohne Kopie außerhalb des Clusters“ bleiben nur dann Information, wenn beim Kunden eine Backup-Software eingetragen ist, aber im Cluster keine Recovery Points davon zu finden sind. Findet sich der Nachweis, sind VMs ohne Backup ein Befund.
- Recovery Points einer Backup-Software zählen nicht mehr zu den Recovery Points der Nutanix-Sicherung (Alter, RPO).
- Der Collector übernimmt von Files keine Namen von Benutzern, Gruppen oder Dienstkonten.
- Bestehende Ausnahmelisten ohne Begründung bleiben wirksam, zeigen „keine Begründung hinterlegt“ und lassen sich nur mit Begründung neu speichern.

**Hinweise**
- Einige Files-Prüfungen sind als „noch nicht an Kundendaten geprüft“ gekennzeichnet.
- Für die Anmeldung der File Server genügt die Leserolle; Hinweise zu den Berechtigungen stehen in der Dokumentation.

## 0.1.12

**Neu**
- Verlaufsdiagramme: Bei Prüfungen zu CPU, Arbeitsspeicher, Speicherbelegung, Latenz, Datenreduktion, Content Cache, der Last der Prism-Central-VM und einigen VM-Werten zeigt der Detailbereich auf Wunsch die Tageswerte der letzten 30 Tage als Diagramm, mit Linien für Warnung und Kritisch. Die Anzeige ist standardmäßig aus („Verlauf anzeigen“ und „Ausblenden“), der Browser merkt sich die Wahl. Bei VM-Prüfungen erscheinen bis zu fünf VMs mit den höchsten Werten. Ältere Läufe und Importe haben keine Verläufe, dort fehlt der Abschnitt.
- Kategorien: Die Balken lassen sich umschalten zwischen „Ampel“ (Farbe nach Score) und „Verteilung“ (Anteile von kritisch, Warnung, Information und grau wie im Hauptbalken).
- Verbindungstest: Bei Erfolg ist das Ergebnis eingeklappt und zeigt nur eine Zusammenfassung (zum Beispiel „14 von 14 APIs erreichbar“). APIs mit Problemen stehen immer sichtbar oben.

**Geändert**
- Der dedizierte NCC-User entfällt. Der NCC-Lauf nutzt immer den Verbindungs-Benutzer; dafür genügt die Rolle Prism Viewer, die Ergebnisse entsprechen denen mit Super Admin. Bereits hinterlegte NCC-Benutzer werden beim Update samt Passwort gelöscht, danach läuft NCC mit dem Verbindungs-Benutzer.
- Die Sammlung legt für die Verläufe zusätzlich Tagesreihen ab (je Cluster etwa 4 KB, dazu bis zu 20 VMs je Kennzahl und Cluster). Der Collector liefert sie mit.

**Hinweise**
- Für den Verlauf von Datenreduktion zeigen manche Umgebungen nur den aktuellen Wert; dort erscheint kein Diagramm.

## 0.1.11

**Geändert**
- Collector im Dauerbetrieb: Die Zustimmung zu den Nutzungsbedingungen merkt sich der Collector. Ein angemeldeter Benutzer bestätigt sie einmal je Installation, weitere Browser und Sitzungen fragen nicht erneut. Bei einer geänderten Fassung der Bedingungen fragt der Collector wieder. Im Einmal-Modus bleibt es bei einer Abfrage je Browser, `HC_ACCEPT_TERMS=true` überspringt sie weiterhin.
- Dokumentation: Der Betrieb ist in zwei Dokumente geteilt, „Betrieb des Health Checks“ und „Betrieb des Collectors“. Die Variablentabellen haben eine neue Spalte „Gilt für“.

**Hinweise**
- Zentrale und Collectors lassen sich unabhängig voneinander aktualisieren. Aktualisiert wird mit einem neuen Abruf des Images und einem Neustart, die Daten bleiben im Volume.

## 0.1.10

**Neu**
- Update-Hinweis: Der Health Check fragt einmal täglich die öffentliche Liste der Veröffentlichungen (GitHub, Projekt `nucheck/nucheck`) nach der neuesten Version. Ist sie neuer, sehen Administratoren in der Seitenleiste „Update verfügbar“ mit Link auf die Release-Seite. Unter Einstellungen → Über stehen die neueste Version, der Zeitpunkt der letzten Prüfung und der Knopf „Jetzt prüfen“. Es wird nichts automatisch aktualisiert, und die Anfrage enthält keine Angaben zur Installation.
- Abschalten: Haken „Nach neuen Versionen fragen“ unter Einstellungen → Über (Administrator) oder auf der Startseite des Collectors; `HC_UPDATE_CHECK=off` schaltet die Abfrage fest aus. Ohne Internetzugang bleibt der Hinweis still.
- Zentrale und Collector: Die Zentrale meldet ihre Version als neueste an die Collectors, die Collector-Liste zeigt „Update verfügbar“ bei älteren Collectors. Ein bei einer Zentrale angemeldeter Collector fragt niemanden sonst; ohne Anmeldung fragt der Dauer-Collector selbst. Der Einmal-Collector fragt nie.

**Geändert**
- Abhängigkeiten der Oberfläche aktualisiert.

## 0.1.9

**Geändert**
- `HC_ACCEPT_TERMS=true` gilt jetzt auch im Collector (Einmal-Modus und Dauerbetrieb): Die Oberfläche fragt dann nicht nach den Nutzungsbedingungen. Bisher wirkte die Variable nur im Health Check.
- Die Images nennen die Nutzungsbedingungen als Lizenz.

## 0.1.8

**Neu**
- **Nutzungsbedingungen und Drittlizenzen in der Anwendung:** Health Check und Collector zeigen sie unter „Lizenz“ (Seitenleiste, Anmeldeseite, Einstellungen → Über, Fußzeile des Collectors), auf Deutsch und Englisch. Die Texte liegen auch als `LICENSE.md` und `THIRD-PARTY-NOTICES.md` im Repository und in den Images unter `/licenses`.
- **Zustimmung beim ersten Anmelden:** Ein Administrator bestätigt die Nutzungsbedingungen einmal je Installation, bei einer geänderten Fassung erneut. Der Collector fragt einmal je Browser. Mit `HC_ACCEPT_TERMS=true` akzeptiert der Betreiber durch die Konfiguration (für automatisierte Installationen).
- **Urheberangabe** „© 2026 nucheck“ in Health Check und Collector.

**Klargestellt**
- Ohne Lizenz darf jeder die Software für die eigene Organisation nutzen. Leistungen für Dritte, zum Beispiel Health Checks für Kunden, brauchen die Systemhaus-Lizenz. Weitergeben, verkaufen und verändern ist nicht erlaubt.

**Hinweise**
- Nach dem Update erscheint beim ersten Anmelden die Abfrage der Nutzungsbedingungen. Sie betrifft nur die Oberfläche: Die Lieferungen der Collectors laufen weiter.
- Zentrale und Collectors lassen sich unabhängig voneinander aktualisieren.

## 0.1.7

Katalog `2026.11.28` (207 Prüfungen).

- **Prüfungen im Ergebnis anpassen:** Im Ergebnis öffnet „Parameter & Regeln anpassen …“ dasselbe Fenster wie der Prüfkatalog, mit dem aktuellen Cluster, der Umgebung und dem Kunden schon gewählt.
- **VMs von der NGT-Prüfung ausnehmen** (`vm.ngt`): Bei den betroffenen Objekten steht ein Haken je VM. Die Ausnahme gilt je Cluster (Standard) oder weiter gefasst.
- **Interne Volume Groups** (von Nutanix oder Integrationen wie Kubernetes-CSI angelegt) zählen in `vm.unattached-vgs` und `vm.iscsi-no-chap` nicht mehr mit.
- **Collector:** Die Liste der Lieferungen ist ab mehr als 5 Einträgen einklappbar. „Nächste Sammlung“ zeigt genau die im Zeitplan eingestellte Uhrzeit.
- Hinweis: Die Angabe, ob eine Volume Group intern ist, liefert der Collector. Zentrale und Collectors auf `0.1.7` heben.

## 0.1.0 bis 0.1.6

Zusammenfassung der Versionen `0.1.0` bis `0.1.6`.

### Health Check
- Prüfkatalog mit Läufen, Bewertung (Score), Vergleich zwischen Läufen und PDF- oder Markdown-Bericht. Oberfläche, Hilfe und Berichte auf Deutsch und Englisch.
- Die Version steht unten links in der Seitenleiste und unter Einstellungen → Über.
- Katalog-Durchgang (`2026.11.24`): Alle Prüfungen wurden einzeln gegen eine Testumgebung durchgesehen, der Katalog hat 207 Prüfungen.
  - **Neu:** Default-Passwort der Prism-Central-Konten (kritisch), letzter Job eines Recovery Plans (Test, Failover, Migration).
  - **Geändert:** VM-Prüfungen zählen nur Gast-VMs. Bei CPU und RAM entscheidet der 30-Tage-Durchschnitt über „kritisch“, ein Spitzenwert allein ist höchstens eine Warnung. Prüfungen ohne Statistik melden „keine Daten“ statt „in Ordnung“. Werte erklären, was gezählt wurde.
  - **Entfernt:** doppelte Lizenzprüfungen und zwei überholte Prüfungen.
- Vier Sicherheitsprüfungen je Cluster (LDAPS, zweites Verzeichnis, lokale Benutzer, Client-Authentifizierung) benötigen die Rolle Super Admin. Mit Prism Viewer erscheinen sie als „nicht prüfbar“ (gewollt).
- LCM je Cluster: Update-Quelle (Nutanix-Portal, Dark Site, Webserver), Auto-Inventory und NCC-Auto-Update.

### Collector
- Einmalig oder im Dauerbetrieb nach Zeitplan, Lieferung verschlüsselt und signiert, Registrierung mit Verbindungscode.
- Einrichtungsseite `/setup` (zweisprachig, ohne Anmeldung): empfohlene Rollen für den Verbindungs-Benutzer in Prism Central.
- Die Version steht in der Fußzeile.
- **Behoben:** Mindestpause von 5 Minuten zwischen Lebenszeichen, VirtIO-Version und letzter Start, VM-Statistik (CPU-Ready, RAM) bei größeren Umgebungen, LCM-Updates mit Status `RECOMMENDED`, Benutzergruppen in Authorization Policies, NFS-Whitelist, IP-Whitelist, NGT „installiert“ statt „aktiviert“.

### Dokumentation und Betrieb
- Funktionsübersicht für Anwender, Anleitung zu Benutzer und Rolle in Prism Central, Anleitung zum Deployment.
- Images für `amd64` und `arm64`.
