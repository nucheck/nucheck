# Benutzer und Rolle in Prism Central

Deutsch · [English](en/prism-central-rolle.md)

Der Health Check und der Collector melden sich mit **einem Benutzer** an Prism Central an. Dieser Benutzer braucht nur **Leserechte**.

## Empfehlung

1. Leg einen **eigenen Dienst-Benutzer** an (zum Beispiel `svc_healthcheck`), nicht das Konto einer Person und nicht `admin`. Ein lokaler Benutzer genügt; ein Verzeichnisbenutzer funktioniert genauso.
2. Weise ihm die eingebaute Rolle **Prism Viewer** (in manchen Versionen **Viewer**) auf alle Cluster und Entitäten zu, und zusätzlich die kleine **Zusatzrolle für Recovery Plans** aus dem nächsten Abschnitt. Wer **alle** Daten sehen will, braucht **Super Admin** (siehe unten). Rollennamen unterscheiden sich je nach Version.
3. Ein **langes, zufälliges Passwort** vergeben und nur im Health Check bzw. im Collector eintragen. Es wird dort verschlüsselt gespeichert und nie angezeigt, nie geloggt und nie geliefert.
4. Beschränke, wenn möglich, die **Anmeldung des Kontos auf die Adresse** des Collectors bzw. Health Checks (Firewall oder Zugriffsliste in Prism Central).
5. Trag in der Oberfläche die Adresse des Prism Central ein, **prüfe das Zertifikat** (Fingerabdruck oder eigene CA) und teste die Verbindung.

## Welche Rolle für welchen Umfang

| Umfang | Rollen des Dienst-Benutzers | Was man bekommt |
|---|---|---|
| Standard (empfohlen) | **Prism Viewer** und die **Zusatzrolle für Recovery Plans** (zusammen, nie die Zusatzrolle allein) | Alle Prüfungen, außer den vier Sicherheitsprüfungen je Cluster (Tabelle unten) |
| Nur Prism Viewer | **Prism Viewer** | Wie Standard, aber die Testläufe der Recovery Plans sind nicht lesbar: ist gar kein Job lesbar, ist „Test-Failover“ „nicht prüfbar“; sind einzelne lesbar, kann ein getesteter Plan als „nie getestet“ erscheinen. Der Status echter Failover fehlt |
| Alle Daten | **Super Admin** | Alles, auch die vier Sicherheitsprüfungen je Cluster |

**Zusatzrolle für Recovery Plans** (eigene Rolle, Name frei wählbar, zum Beispiel `nucheck-recovery-test`): acht Berechtigungen in zwei Gruppen.

- **Testläufe lesbar** (Test-Failover): `Validate_Recovery_Plan`, `Validate_Recovery_Plan_Config`, `Test_Recovery_Plan`, `Test_Failover_Recovery_Plan_Config`.
- **Echte Failover lesbar** (Failover, Migrate, Witness-Failover): `Planned_Failover_Recovery_Plan`, `Planned_Failover_Recovery_Plan_Config`, `Unplanned_Failover_Recovery_Plan`, `Unplanned_Failover_Recovery_Plan_Config`. Ohne sie sieht der Health Check nur die Test-Failover: Der Check „Letzter Recovery-Plan-Job“ übersieht dann fehlgeschlagene echte Failover und Migrationen, und „Test-Failover“ kann den echten Failover eines Plans nicht nennen.

**Wichtig zur Sicherheit:** Prism Central trennt Lesen und Auslösen bei diesen Jobs nicht. Die Berechtigungen machen die Jobs lesbar, **erlauben dem Konto technisch aber auch, einen Test-Failover, Failover oder eine Migration zu starten**. Der Health Check und der Collector tun das nie (sie lesen nur). Wer das Risiko für das Konto nicht tragen will, nimmt nur die erste Gruppe (dann fehlt `lastJobStatus`) oder lässt die Zusatzrolle ganz weg und nimmt die Einschränkung in der Zeile „Nur Prism Viewer“ in Kauf. Die Zusatzrolle muss **zusätzlich** zu Prism Viewer zugeordnet sein: eine eigene Rolle allein, auch mit allen lesenden Berechtigungen, wird für die Aufrufe an die Cluster abgelehnt.

## Nutanix Files

Für die Prüfungen von Nutanix Files (Modul Files) genügt **Prism Viewer**: Die File Server, Freigaben, Statistiken, Quotas, Verzeichnisdienst und Alarme sind lesbar. Empfohlen wird, dem Dienst-Benutzer **zusätzlich die Rolle Files Viewer** zuzuweisen (auf die File Server oder alle Entitäten). Sie ist für das Lesen nicht erforderlich, deckt aber ab, dass die Files-Schnittstellen je nach Version oder Konfiguration eine eigene Leseberechtigung verlangen. Weitere Berechtigungen sind nicht nötig. Ein Dauer-Collector sammelt die File Server eines Prism Central mit; welche davon ausgewertet werden, entscheidet die Lizenz bei der Zentrale (Anzahl der File Server).

## Nutanix Objects

Für die Prüfungen von Nutanix Objects (Modul Objects) genügt **Prism Viewer allein nicht**: Die Objects-Schnittstelle liefert dann eine leere Liste und lehnt den Zugriff auf Object Stores, Buckets und Storage Backends mit 403 ab. Der Dienst-Benutzer braucht **zusätzlich die Rolle Objects Viewer** (auf die Object Stores oder alle Entitäten), danach sind Object Stores, Buckets, Replikation, Zertifikate, Storage Backends, Statistiken, Version und Alarme lesbar. Weitere Berechtigungen sind nicht nötig, die Rolle ändert nichts.

Fehlt die Rolle, zeigt die Verbindungsprüfung die Object Stores des Prism Central mit einer Warnung („ohne Leserecht auf Objects“), und ihre Prüfungen erscheinen als „nicht prüfbar“.

Das **Zertifikat** des Object Stores liest der Collector direkt an der Client-Adresse des Object Stores (erste Public-IP, Port 443); die Schnittstelle nennt weder Aussteller noch Ablaufdatum. Der Rechner mit dem Collector (oder der Zentrale, bei direkter Anbindung) muss diese Adresse erreichen können. Ist sie nicht erreichbar, erscheinen die beiden Zertifikatsprüfungen als „nicht prüfbar“. Es wird nur das Zertifikat gelesen, keine Daten.

Ein Dauer-Collector sammelt die Object Stores eines Prism Central mit; welche davon ausgewertet werden, entscheidet die Lizenz bei der Zentrale (Anzahl der Object Stores).

## Was mit nur Prism Viewer fehlt

Diese Daten kommen **ausschließlich mit Super Admin**. Mit Prism Viewer (auch mit der Zusatzrolle) erscheinen die Prüfungen als „nicht prüfbar mit Prism Viewer (gewollt)“, und im Reiter „Quellen“ steht ein 403 an Prism Element.

**Super Admin wird im Dauerbetrieb nicht verlangt:** Ein prüfendes Werkzeug soll kein dauerhaftes Administratorkonto je Cluster halten. „Nicht prüfbar“ ist weder „in Ordnung“ noch ein Fund und **senkt den Score nicht**. Wer die vier Prüfungen trotzdem braucht, kann einen Super-Admin-Benutzer eintragen (siehe Hinweis unten); empfohlen ist das nicht.

| Prüfung | Daten, die fehlen | Was sonst sichtbar wäre |
|---|---|---|
| `sec.directory-ldaps` | Verzeichnisdienste je Cluster: Name, URL, LDAP oder LDAPS | Unverschlüsseltes LDAP an einem Cluster (Handlungsbedarf) bliebe unsichtbar |
| `sec.directory-secondary` | Verzeichnisdienste je Cluster: Sekundär-URL | Fehlender zweiter Server (Verbesserungspotenzial) bliebe unsichtbar |
| `sec.local-users` | Lokale Benutzer je Cluster: Name, aktiv, Rollen im Cluster | Anzahl lokaler Konten und Konten mit Admin-Rolle (Information) |
| `sec.client-auth` | Client-Authentifizierung je Cluster: aktiv, CRL, OCSP | Einstellung der Client-Authentifizierung (Information) |

Warum: Diese Aufrufe gehen über Prism Central an **Prism Element** (v1 und v2.0 der API). Prism Viewer, Prism Admin, eine eigene Rolle mit allen lesenden Berechtigungen, ein Dienstkonto mit API-Schlüssel und Cluster Admin werden mit 403 abgelehnt, nur Super Admin kommt durch. Eine Rolle zwischen Prism Viewer und Super Admin, die das freischaltet, gibt es nicht. Prism Centrals v4-Schnittstelle liefert für diese Prüfungen nur die Daten von Prism Central, nicht die der Cluster.

**Hinweis zu Super Admin:** Die Rolle darf alles ändern. Der Collector liest nur und ändert nichts. Das Passwort wird im Dauerbetrieb verschlüsselt gespeichert. Super Admin nur ausnahmsweise verwenden, wenn die vier Sicherheitsprüfungen unbedingt gebraucht werden, mit einem eigenen Dienst-Benutzer, einem langen Passwort und eingeschränkter Anmeldung (siehe Empfehlung, Punkt 4).

## Was der Benutzer tatsächlich braucht

Gelesen werden Cluster, Hosts, VMs, Speicher, Netzwerke, Sicherheits- und Datensicherungs-Einstellungen, Benutzerverwaltung, Zertifikate und Aufgaben. Eine **Aufzählung der Bereiche** steht in [gesammelte-daten.md](gesammelte-daten.md).

Fehlt dem Benutzer ein Recht, **bricht nichts ab**: der betroffene Check erscheint als „nicht prüfbar“, und im Reiter „Quellen“ des Health Checks steht, welche Abfrage nicht erlaubt war. Mit der Zeit lässt sich so genau ablesen, was die gewählte Rolle nicht sieht.

## Hinweis zu `POST`

Einige **lesende** Abfragen der Nutanix-API sind technisch `POST`-Aufrufe, zum Beispiel die Listen der v3-API (`…/vms/list`, `…/groups`). Sie ändern nichts. Das Tool ruft keine Endpunkte auf, die Konfigurationen anlegen, ändern oder löschen. Einzige Ausnahme ist der **optionale NCC-Lauf** (nächster Abschnitt).

## Optional: NCC-Lauf

Mit der Option „frischen NCC-Lauf starten“ stößt das Tool eine Prüfung auf dem Cluster an (dauert etwa 10 bis 30 Minuten). Dafür genügt als Mindestrolle **Prism Viewer**. Prism Admin und Super Admin dürfen NCC ebenfalls starten. Der Lauf nutzt den Verbindungs-Benutzer, ein eigener NCC-Benutzer ist nicht nötig. Ohne diese Option werden die vorhandenen NCC-Ergebnisse gelesen.

## Wenn sich etwas ändert

- **Passwort ändern:** in Prism Central und danach in der Oberfläche des Health Checks bzw. des Collectors neu eintragen. Beim Collector im Dauerbetrieb unter „Verbindung“.
- **Konto sperren oder löschen:** Der Collector meldet beim nächsten Lauf einen Fehler und liefert nichts mehr. Es gehen keine Daten verloren.
- **Zugriff entziehen:** Sperre das Konto in Prism Central. Der Dienstleister kann dann nichts mehr lesen; bereits gelieferte Daten bleiben beim Dienstleister (Löschung: siehe [betrieb.md](betrieb.md), „Aufbewahrung und Löschen“).
