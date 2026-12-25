# Falkenfurt

Falkenfurt ist ein eigenständiges mittelalterliches Echtzeitstrategiespiel für ein bis vier Personen. Es läuft auf Deutsch im Browser und lässt sich mit Maus oder Touch bedienen.

![Flusstal aus dem 3D-Renderer](public/flusstal.webp)

## Das Flusstal in 3D

Über **Flusstal in 3D** im Hauptmenü oder direkt unter `/tal.html` startest du ein separates Einzelspieler-Dorf. Im Tal arbeiten 20 Bauern und vier Ritter bewachen die Brücke. Dein Spielstand bleibt im Browser und ist von den bisherigen Reichen getrennt. Das Flusstal hat noch keine Gegner oder Online-Partien.

- Ziehe die Karte mit der Maus oder einem Finger. Drehe mit Q/E, der rechten Maustaste oder zwei Fingern. Mit dem Mausrad oder zwei Fingern zoomst du. H bringt dich zurück.
- Tippe eine Person und dann ihr Ziel an. Mit **Auswahl** kannst du einen Rahmen um die Gruppe ziehen. Unter **Heer** stehen Linie, Keil und Block zur Wahl.
- Eine Mauer ziehst du vom ersten bis zum letzten Punkt. **Los** bestätigt den Auftrag. Über **Gelände** lässt du einen Hügel aufschütten, Boden abtragen, eine Fläche ebnen oder Bäume roden.
- Die Bauern liefern am Markt. Neue Felder passen unter anderem auf die Wiese jenseits der Brücke. In der Burg kannst du weitere Bauern und Ritter anwerben.

Die Module unter `public/tal/` erzeugen die Modelle und Oberflächen direkt aus Geometrie. Ein Worker berechnet Gelände und Schatten. WebGL 2 speichert Farbe und Tiefenwerte der statischen Geometrie zwischen Kamerabewegungen. Ein WebGL-1-Pfad und ein Software-Renderer sind als Rückfalloptionen enthalten. Die Abbildung oben ist eine mit dem Software-Renderer berechnete Ansicht ohne Bedienelemente.

## Lokal starten

Du brauchst Node.js 24 mit dem integrierten SQLite-Modul und npm.

```sh
git clone https://github.com/Wolfoeden/ageofempires-webbased.git
cd ageofempires-webbased
npm install
npm run dev
```

Öffne die im Terminal ausgegebene lokale Adresse. Wähle **Gegen KI spielen** für eine Einzelpartie. Unter **Online spielen** legt der Gastgeber den Modus und die Verteilung der Plätze auf die Reiche fest. Alle anderen öffnen den Einladungslink und wählen einen Platz. Sobald der letzte Platz besetzt ist, startet der Countdown. Zwei getrennte Browserprofile auf demselben Rechner eignen sich zum Ausprobieren. Ein localhost-Link funktioniert nur auf dem eigenen Gerät.

```sh
npm test
npm run build
npm start
```

Der lokale Vite-Server bindet an die Loopback-Adresse und lädt die Spiel-API über die native TypeScript-Unterstützung von Node. Die Vorschau dient dem lokalen Testen. Für öffentliches Hosting braucht die Anwendung einen dauerhaften Server mit Zugriffsschutz, HTTPS und einer persistenten Datenbank. Statisches Hosting allein unterstützt keine Duelle. Die selbst gehostete Fassung nutzt SQLite und ist unabhängig von der gehosteten Spielseite.

## Reiche und Bündnisse

Eine Farbe steht für ein Reich. Spieler derselben Farbe teilen sich alle Einheiten, Ressourcen, Gebäude und Forschungen. Beide können gleichzeitig Befehle erteilen. Bei widersprüchlichen Befehlen an dieselbe Einheit gilt der zuletzt vom Server angenommene. Eine Aufgabe gilt für das ganze Reich.

| Plätze | Verteilung |
| --- | --- |
| 2 | Duell |
| 3 | Zwei im selben Reich gegen einen, zwei verbündete Einzelreiche gegen einen oder jeder gegen jeden |
| 4 | Zwei geteilte Reiche, zwei Bündnisse, vier Einzelreiche, drei gegen einen im Verhältnis 3+1 oder ein Zweierreich und zwei unabhängige Einzelreiche |

Wer **3 · Zwei in einem Reich gegen einen** wählt, teilt die blaue Burg mit Platz 2. Platz 3 führt Rot. Verbündete verschiedener Farben haben eigene Kassen und können die Tore des anderen passieren. Wer den Einladungslink kennt, kann einen freien Platz besetzen. Gib ihn nur an deine Mitspieler weiter.

## Gelände gestalten

Im **Freien Spiel** startest du allein, ohne Zeitlimit und mit allen Zeitaltern. In den normalen Partien kannst du auch online gemeinsam die Landschaft verändern. In der reinen Feldschlacht gibt es keine Bauern.

Wähle einen oder mehrere Bauern aus und öffne **Gelände** oder drücke **T**. Wähle eine Tätigkeit, markiere einen Punkt oder die Enden eines Streifens und bestätige mit **Los** oder der Eingabetaste. Ohne eine eigene Auswahl machen sich bis zu drei verfügbare Bauern auf den Weg.

- Mit **Ebnen** bereitest du einen Hang auf Felder vor. Der erste Punkt gibt die Zielhöhe vor.
- Mit **Anheben** schüttest du einen Wall auf. Mit **Abtragen** senkst du den Boden oder entfernst einen Felsgrat.
- Auf einem **Weg** bewegen sich auch Gegner schneller. **Roden** schafft Platz und bringt Holz. **Pflanzen** legt ein Holzvorkommen an.

## Spielen

- Mit **Gegenwehr** verfolgen Soldaten und Bauern ihren Angreifer. Wähle **Halten**, damit sie sich nicht weglocken lassen.
- Goten bilden Infanterie schneller aus, Perser die Reiterei. Römer können in der Kaserne Legionäre ausbilden und den Schildblock erforschen.
- In einer **Feldschlacht** stehen pro Reich anfangs 50.400 Fußsoldaten und 10.240 Reiter bereit. Bewegung und Kampf werden für 166 Verbände je Seite berechnet. Wähle die Mitte, einen Flügel oder alle, dann Block, Linie, Keil, Zange oder Ring und ein Ziel. **Angriff** richtet die Formation auf den nächsten Gegner aus. Pfeile, Speere und Angriffe von hinten haben unterschiedliche Wirkung. Bei weniger als fünf Prozent der Anfangsstärke zieht ein Heer ab.
- Die Hauptburg bietet **Festung** für zähere Mauern und automatische Reparaturen oder **Feldzug** für schnellere Truppen und stärkere Rammböcke. Der erste Entschluss ist kostenlos. Ein Wechsel kostet 150 Gold.
- Baue Felder auf flachem Boden. Ein Bauer sät und erntet automatisch. Eine Mühle in der Nähe erhöht den Ertrag. Im Gotteshaus ausgebildete Pfarrer heilen Verbündete und begleiten eine gewählte Einheit.
- **Endlosreich** hat keine Zeitbegrenzung. Wer die gegnerische Hauptstadt besiegt, gewinnt eine Krone. Die Hauptstadt wird wieder aufgebaut und zwei Minuten Waffenruhe beginnen. Dörfer und Forschungen bleiben bestehen. Belagerung und Fahnenkampf sind eigene Spielmodi mit einer Siegbedingung.
- Die Karten reichen bis 16.720 × 9.410 Welteinheiten. Auf Bergkuppen kann gebaut werden. Gefälle beeinflusst das Lauftempo. Angriffe aus mehr als 25 Höhenpunkten über dem Ziel verursachen 25 % zusätzlichen Schaden.
- Unter **Bauen** blätterst du mit dem Seitenknopf durch die Gebäude. Ziehe Mauern mit der Maus oder tippe Start und Ende an. Eine Mauer kann auch über Fels, Wald und Wasser verlaufen. Gebäude und Kartengrenzen bleiben geschützt. Halte Umschalt gedrückt, um direkt an einer Ecke weiterzubauen. Wähle einen fertigen Mauerabschnitt und dann **Tor einbauen**.
- Wähle das Ausbildungsgebäude und dann eine Einheit. Ein Rechtsklick setzt den Sammelpunkt. Forschungen und Ausbildung verwenden die jeweilige Produktionsstätte.
- Ab der Grafschaft kannst du neue Dorfzentren gründen. Ein Markt, eine Kaserne oder ein Gotteshaus erlauben je eine Spezialisierung. Drei und sechs verschiedene Gebäudearten im Umkreis erhöhen die Stufe. Die dritte Stufe schaltet ein örtliches Großprojekt frei.

| Eingabe | Aktion |
| --- | --- |
| H / N | Hauptstadt / nächstes Dorf |
| A / B / F / S | Armee / Bauer / Angriff / Stopp |
| Maus am Rand oder Pfeiltasten | Karte bewegen |
| R | Randscrollen umschalten |
| Mausrad, zwei Finger oder + / − | Zoom |
| Strg + 1 bis 5 | Auswahl als Gruppe merken |
| Umschalt beim Bauen | Mehrfach platzieren |
| Esc | Aktion abbrechen |

## Spielstände

Solo speichert alle zwölf Sekunden und beim bewussten Speichern in IndexedDB. Die gespeicherten Welten gehören zum Browserprofil und zur jeweiligen Website. Online speichert der Server die Welt, der Browser den Zugang zum eigenen Platz. In Partien ohne Zeitlimit pausiert der Server nach fünf Sekunden, wenn ein noch aktives Reich von niemandem mehr geführt wird. Räume mit Zeitlimit verfallen nach 90 Minuten. **Welten fortsetzen** führt zu den gespeicherten Partien.

Der lokale Server legt die Datei `worlds.sqlite` im Verzeichnis `~/.falkenfurt` an. Mit `FALKENFURT_DATA` kannst du ein anderes Verzeichnis außerhalb des Webprojekts wählen. Löschen der Browserdaten kann Solo-Partien und Online-Zugänge unwiederbringlich entfernen. Sichere die Datenbank bei gestopptem Server und veröffentliche keine Datenbankdateien oder Zugangsschlüssel.

## Entwicklung

`game/core.ts` enthält Simulation, Höhenfeld, Bau- und Kampflogik. `game/paint.ts` zeichnet die Karte, `game/client.ts` verarbeitet Befehle und synchronisiert die Partie. Die gemeinsame Route in `app/api/match/route.ts` läuft mit dem lokalen SQLite-Adapter aus `database.mjs`. Tests in `tests/` simulieren Kämpfe, Siedlungen, das Eingabeverhalten und zeitversetzte Mehrspielerpartien.

## Lizenz

Eigenständiger Spielcode und die für Falkenfurt erzeugten Spielgrafiken in diesem Repository stehen unter der [MIT-Lizenz](LICENSE), soweit Rechte daran bestehen. Die Grafiken wurden mit Unterstützung generativer Bildwerkzeuge erstellt. Externe Abhängigkeiten unterliegen ihren eigenen Lizenzen. Dieses unabhängige Projekt enthält keine Spieldateien kommerzieller Vorbilder.
