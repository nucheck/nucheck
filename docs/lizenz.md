# Lizenz und Umfang

Deutsch · [English](en/lizenz.md)

Der Health Check ist ohne Lizenz für **ein Prism Central und ein Prism Element** nutzbar. Eine Lizenz nennt die erlaubte Anzahl und schaltet Zusatzmodule frei. Die Lizenz wird **offline** geprüft: Der Lizenzcode ist signiert und wird im Container gegen einen eingebauten Schlüssel verifiziert. Es gibt keine Verbindung zum Hersteller und keine Telemetrie.

## 1. Was ohne Lizenz enthalten ist

| Leistung | Ohne Lizenz | Mit Lizenz |
|---|---|---|
| Prüfungen für Prism Central und Prism Element | enthalten | enthalten |
| Prism Central | eines | die Anzahl, die die Lizenz nennt, in Schritten von eins, oder unbegrenzt |
| Prism Element (ein überwachtes Cluster) | eines | die Anzahl, die die Lizenz nennt, in Schritten von eins, oder unbegrenzt |
| Zusatzmodule Flow, Files, Objects | nicht enthalten | die Module, die die Lizenz nennt, jedes einzeln |
| File Server (Nutanix Files, Modul Files) | keiner | die Anzahl, die die Lizenz nennt, in Schritten von eins, oder unbegrenzt; mit Systemhaus-Lizenz immer ohne Begrenzung |
| Object Stores (Nutanix Objects, Modul Objects) | keiner | die Anzahl, die die Lizenz nennt, in Schritten von eins, oder unbegrenzt; mit Systemhaus-Lizenz immer ohne Begrenzung |
| Systemhaus-Modus (mehrere Kunden, Empfang für Collectors) | nicht verfügbar | mit Systemhaus-Lizenz, dort ohne Begrenzung und mit allen Modulen |

Ein **Prism Element** ist ein überwachtes Cluster, egal ob es an einem Prism Central registriert ist oder einzeln angebunden wird. Das Prism Central selbst zählt nicht als Prism Element. Die Zusatzmodule ändern die Anzahl der Prism Centrals und Prism Elements **nicht**: Eine Lizenz nur mit Modulen lässt es bei einem Prism Central und einem Prism Element.

Ein **File Server** ist ein Nutanix-Files-Server eines Prism Central, egal wie viele File-Server-VMs er hat, und zählt einmal. Das Modul Files hat **keinen freien Platz**: Die Lizenz nennt mit dem Modul die Anzahl der File Server. Ohne Modul oder ohne Anzahl wird kein File Server ausgewertet oder angezeigt, auch nicht ohne Lizenz.

Ein **Object Store** ist ein Nutanix-Objects-Store eines Prism Central, egal wie viele Worker-VMs er hat, und zählt einmal. Das Modul Objects folgt denselben Regeln wie Files: Die Lizenz nennt mit dem Modul die Anzahl der Object Stores, es gibt keinen freien Platz, und ohne Modul oder ohne Anzahl wird kein Object Store ausgewertet oder angezeigt.

Die Prüfungen eines Moduls ohne Lizenz werden **nicht ausgeführt**. Sie erscheinen weder in den Ergebnissen noch im Bericht.

## 2. Lizenz eintragen

Der Lizenzcode (`NTXHC1.…`) wird in der Oberfläche unter *Einstellungen → Lizenz* eingetragen. Dort stehen auch der Umfang (angebunden und erlaubt) und das Ablaufdatum. Alternativ lässt er sich beim Start mit der Variable `HC_LICENSE` setzen, zum Beispiel in der `.env`-Datei des Containers:

```sh
HC_LICENSE=NTXHC1.…
```

Die Lizenz stellt der Hersteller aus. Sie nennt den Lizenznehmer, die Anzahl der Prism Centrals und Prism Elements, die Module und optional ein Ablaufdatum. Beispiel: ein Prism Central mit drei Prism Elements, dazu das Modul Files.

## 3. Mehr Cluster als erlaubte Prism Elements

Ein Prism Central kann mehrere Cluster verwalten. Der Health Check überwacht so viele davon, wie Prism Elements erlaubt sind (ohne Lizenz eines). Nach dem Verbindungstest bleiben die ersten Cluster eingeschaltet, die übrigen sind aus. Die überwachten Cluster lassen sich wählen: Wird ein eingeschaltetes ausgeschaltet, lässt sich ein anderes einschalten. Das Prism Central selbst ist immer enthalten.

Ein einzelnes Prism Element ist eine Umgebung mit genau einem Cluster und zählt als ein Prism Element.

File Server verhalten sich ebenso: Nach dem Verbindungstest bleiben die ersten File Server eingeschaltet, so viele wie die Lizenz erlaubt, die übrigen sind aus. Wird ein eingeschalteter ausgeschaltet, lässt sich ein anderer einschalten. Neue Plätze durch eine Lizenz mit höherer Anzahl schalten File Server nicht von selbst ein. Object Stores verhalten sich genauso.

## 4. Wenn die Lizenz abläuft

- Es gilt wieder der Umfang ohne Lizenz. Vorhandene Ergebnisse und Berichte bleiben lesbar.
- Ist dann mehr angebunden, als erlaubt ist, starten **neue Läufe nicht**, bis es wieder passt oder die Lizenz erneuert wurde. Es wird nichts gelöscht.
- Prüfungen von Modulen, die nicht mehr lizenziert sind, laufen in neuen Läufen nicht mehr. Ältere Ergebnisse bleiben erhalten.
- Im Systemhaus-Modus ist die Anzahl nie begrenzt. Läuft die Systemhaus-Lizenz ab, nimmt der Empfang keine Lieferungen mehr an (die Collectors puffern und liefern nach der Erneuerung nach), und neue Kunden lassen sich nicht anlegen.

## 5. Nutzungsbedingungen

Ohne Lizenz darf jeder die Software für die eigene Organisation nutzen, privat oder im eigenen Unternehmen. Leistungen für Dritte, zum Beispiel Health Checks für Kunden, gelten als kommerzielle Nutzung und brauchen die Systemhaus-Lizenz. Weitergeben, verkaufen, vermieten und verändern sind nicht erlaubt. Die Container-Images dürfen für die eigene Nutzung unverändert in eigene Registries gespiegelt werden. Der vollständige Text steht in der Datei `LICENSE.md` im Repository und in der Anwendung (Seitenleiste „Lizenz“, Anmeldeseite, Einstellungen → Über, im Collector in der Fußzeile). Beim ersten Anmelden bestätigt ein Administrator die Nutzungsbedingungen, bei einer geänderten Fassung noch einmal. Der Collector fragt einmal je Browser. Wer die Abfrage nicht in der Oberfläche beantworten will, setzt `HC_ACCEPT_TERMS=true` (der Betreiber akzeptiert dann durch die Konfiguration). Die Lizenzen der enthaltenen Fremdkomponenten stehen in `THIRD-PARTY-NOTICES.md` und im Image unter `/licenses`.
