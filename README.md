# Falkenfurt

Falkenfurt ist ein eigenständiges mittelalterliches Echtzeitstrategiespiel für zwei Personen oder eine Partie gegen den Computer. Es läuft im Browser und hat eine deutsche Oberfläche.

![Zwillingsfurt](public/karte-furt.webp)

## Lokal starten

Du brauchst Node.js 24 mit dem integrierten SQLite-Modul und npm.

```sh
git clone https://github.com/Wolfoeden/ageofempires-webbased.git
cd ageofempires-webbased
npm install
npm run dev
```

Öffne die im Terminal ausgegebene lokale Adresse. Wähle **Gegen KI spielen** für eine Einzelpartie. Für zwei Spieler erstellt eine Person einen Raum, die andere öffnet den Einladungslink auf demselben Server. Zwei getrennte Browserprofile auf demselben Rechner eignen sich zum Ausprobieren. Ein localhost-Link funktioniert nur auf dem eigenen Gerät.

```sh
npm test
npm run build
npm start
```

Der lokale Vite-Server bindet an die Loopback-Adresse und lädt die Spiel-API über die native TypeScript-Unterstützung von Node. Die Vorschau dient dem lokalen Testen. Für öffentliches Hosting braucht die Anwendung einen dauerhaften Server mit Zugriffsschutz, HTTPS und einer persistenten Datenbank. Statisches Hosting allein unterstützt keine Duelle. Die selbst gehostete Fassung nutzt SQLite und ist unabhängig von der gehosteten Spielseite.

## Spielen

- Wähle Goten für schnelle Infanterie und Schildhüter oder Perser für schnelle Reiterausbildung und Bogenreiter.
- **Endlosreich** hat keine Zeitbegrenzung. Wer die gegnerische Hauptstadt besiegt, gewinnt eine Krone. Die Hauptstadt wird wieder aufgebaut und zwei Minuten Waffenruhe beginnen. Dörfer und Forschungen bleiben bestehen. Belagerung und Fahnenkampf sind eigene Spielmodi mit einer Siegbedingung.
- Die Karten reichen bis 16.720 × 9.410 Welteinheiten. Auf Bergkuppen kann gebaut werden. Gefälle beeinflusst das Lauftempo. Angriffe aus mehr als 25 Höhenpunkten über dem Ziel verursachen 25 % zusätzlichen Schaden.
- Unter **Bauen** blätterst du mit dem Seitenknopf durch die Gebäude. Setze bei Mauern Start- und Endpunkt. Reiße einen Abschnitt ab, um Platz für ein Tor zu schaffen.
- Wähle das Ausbildungsgebäude und dann eine Einheit. Ein Rechtsklick setzt den Sammelpunkt. Forschungen und Ausbildung verwenden die jeweilige Produktionsstätte.
- Ab der Grafschaft kannst du neue Dorfzentren gründen. Ein Markt, eine Kaserne oder ein Gotteshaus erlauben je eine Spezialisierung. Drei und sechs verschiedene Gebäudearten im Umkreis erhöhen die Stufe. Die dritte Stufe schaltet ein örtliches Großprojekt frei.

| Eingabe | Aktion |
| --- | --- |
| H / N | Hauptstadt / nächstes Dorf |
| A / B / F / S | Armee / Bauer / Angriff / Stopp |
| Maus am Rand oder Pfeiltasten | Karte bewegen |
| R | Randscrollen umschalten |
| Mausrad oder + / − | Zoom |
| Strg + 1 bis 5 | Auswahl als Gruppe merken |
| Umschalt beim Bauen | Mehrfach platzieren |
| Esc | Aktion abbrechen |

## Spielstände

Solo speichert alle zwölf Sekunden und beim bewussten Speichern in IndexedDB. Die gespeicherten Welten gehören zum Browserprofil und zur jeweiligen Website. Online speichert der Server die Welt, der Browser den Zugang zum eigenen Platz. Nach fünf Sekunden ohne Verbindung eines Spielers pausiert der Server Partien ohne Zeitlimit. Räume mit Zeitlimit verfallen nach 90 Minuten. **Welten fortsetzen** führt zu den gespeicherten Partien.

Der lokale Server legt die Datei `worlds.sqlite` im Verzeichnis `~/.falkenfurt` an. Mit `FALKENFURT_DATA` kannst du ein anderes Verzeichnis außerhalb des Webprojekts wählen. Löschen der Browserdaten kann Solo-Partien und Online-Zugänge unwiederbringlich entfernen. Sichere die Datenbank bei gestopptem Server und veröffentliche keine Datenbankdateien oder Zugangsschlüssel.

## Entwicklung

`game/core.ts` enthält Simulation, Höhenfeld, Bau- und Kampflogik. `game/paint.ts` zeichnet die Karte, `game/client.ts` verarbeitet Befehle und synchronisiert die Partie. Die gemeinsame Route in `app/api/match/route.ts` läuft mit dem lokalen SQLite-Adapter aus `database.mjs`. Tests in `tests/` simulieren Kämpfe, Siedlungen, das Eingabeverhalten und zeitversetzte Mehrspielerpartien.

## Lizenz

Eigenständiger Spielcode und die für Falkenfurt erzeugten Spielgrafiken in diesem Repository stehen unter der [MIT-Lizenz](LICENSE), soweit Rechte daran bestehen. Die Grafiken wurden mit Unterstützung generativer Bildwerkzeuge erstellt. Externe Abhängigkeiten unterliegen ihren eigenen Lizenzen. Dieses unabhängige Projekt enthält keine Spieldateien kommerzieller Vorbilder.
