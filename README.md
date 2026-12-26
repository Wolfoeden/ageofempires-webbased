# Falkenfurt · Das Flusstal

In Falkenfurt baust du auf einem Hochplateau dein eigenes Reich auf. Die Landschaft von 9.216 × 6.144 Metern hat eine Höhenkarte mit 3.072 × 2.048 Messpunkten im Abstand von drei Metern und 513.954 Baumpositionen. Die Spielfläche für deine Siedlung ist zunächst auf 338 × 338 Meter um deine Burg begrenzt.

## Spielen

- Die Startseite und `/welt.html` führen ins Dorf. Mit `/welt.html?frei=1` erkundest du das gleiche Tal ohne Siedlung oder Onlinezugriff.
- Ziehen verschiebt die Kamera. Mausrad oder zwei Finger zoomen. Mit rechts ziehen oder zwei Finger drehen ändert den Blickwinkel. WASD bewegt die Kamera, Q und E drehen sie, R und F neigen sie. H blendet die Bedienung aus.
- Tippe auf eine Figur und danach auf ihr Ziel. Am Desktop erweitert die Umschalttaste die Auswahl. **Bauern** und **Heer** wählen Gruppen. **Heimat** führt zur Burg zurück.
- **Bauen** öffnet die Bauauswahl. Tippe auf den Boden und bestätige den Auftrag. Wähle für Mauern zwei Endpunkte. Mit Anheben, Abtragen und Ebnen gestalten die Bauern das Gelände. Mit Roden fällen sie einzelne Bäume. Der erste Bauer eines neuen Felds bleibt dort. In jedes neue Haus zieht ein Bauer ein.
- **Feldzug** öffnet die Testliga. Meldet euch mit zwei getrennten Browserprofilen oder Geräten auf derselben Instanz kampfbereit. Eine Person greift die andere an. Beide erhalten zehn Ritter. Schildwall schlägt Sturm, Sturm schlägt Flanke und Flanke schlägt Schildwall. Jeder Sieg bringt 25 Punkte, eine Niederlage kostet bis zu 15. Eine Partie läuft auch weiter, wenn der Tab geschlossen wird.
- Dein Dorf ist vor Angriffen geschützt. Die Simulation pausiert im Hintergrund. Nach einem Duell gelten 30 Sekunden Waffenruhe, danach ist eine erneute Anmeldung erforderlich.

## Lokal starten

Du brauchst Node.js ab Version 24 und npm. Führe im Projektordner `npm install` und dann `npm run dev` aus. Öffne die angezeigte lokale Adresse. Für eine Produktionsvorschau nutze `npm run build` und `npm start`. Der Server bindet standardmäßig an die lokale Adresse. Statisches Hosting allein unterstützt die Liga nicht.

## Spielstände und Grenzen

Siedlung und persönlicher Zugangsschlüssel zur Liga liegen im Browserprofil. Es gibt keine Kontowiederherstellung. Wer die Browserdaten löscht, verliert seinen Zugang. Alte Spielstände bleiben unberührt. Die Rangliste zeigt automatisch erzeugte Namen. In der Testliga gibt es weder gemeinsame Weltkarte mit fremden Siedlungen noch Belagerungen. Die Liga verwendet eine gemeinsame Datenbankzeile für höchstens 600 Profile. Unbenutzte Besucherplätze werden nach einem Tag freigegeben. Der Prototyp ist für kleine Gruppen gedacht und bietet keinen Schutz gegen Mehrfachkonten.

Der lokale Server legt die Datei `worlds.sqlite` im Verzeichnis `~/.falkenfurt` an. Mit `FALKENFURT_DATA` kannst du ein anderes Verzeichnis außerhalb des Webprojekts wählen. Sichere die Datenbank bei gestopptem Server und veröffentliche keine Datenbankdateien oder Zugangsschlüssel.

## Entwicklung

`public/welt/` enthält Landschaft, Steuerung, WebGL- und Software-Renderer sowie die Anbindung der Dorfmechanik aus `public/tal/`. `game/crown.ts` berechnet die Ligaduelle auf dem Server. `app/api/match/route.ts` benutzt den lokalen SQLite-Adapter aus `database.mjs`. Mit `npm test` prüfst du Terrain, Kameras, Bauern, Bauaufträge und Ligawertung sowie die bisherigen Simulationsmodule.

## Lizenz

Eigenständiger Spielcode und die für Falkenfurt erzeugten Spielgrafiken in diesem Repository stehen unter der [MIT-Lizenz](LICENSE), soweit Rechte daran bestehen. Die Grafiken wurden mit Unterstützung generativer Bildwerkzeuge erstellt. Externe Abhängigkeiten unterliegen ihren eigenen Lizenzen. Dieses unabhängige Projekt enthält keine Spieldateien kommerzieller Vorbilder.
