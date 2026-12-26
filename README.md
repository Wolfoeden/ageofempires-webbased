# Falkenfurt · Das Flusstal

In Falkenfurt kannst du im gesamten Flusstal siedeln. Die Landschaft von 9.216 × 6.144 Metern hat eine Höhenkarte mit 3.072 × 2.048 Messpunkten im Abstand von drei Metern und 513.954 Baumpositionen. Die Bauplätze folgen deiner Auswahl auf dem Boden. Steile Hänge, Wasser und belegte Stellen schränken den Bau ein. Drei Pässe und elf Furten verbinden die Regionen.

## Heere, Arbeit und Flächen

- **Bauern** öffnet die untätige Gruppe. Mit **Zeigen** springst du zum ersten Treffer. Du kannst Holzfäller, Steinmetze, Feldarbeiter, Jäger oder laufende Bauern umverteilen. Wer baut, bleibt beim Auftrag. Wähle direkt am Steinbruch **Alle Untätigen**, um diesen Ort zu besetzen.
- **Heer · Ausbilden** zeigt alle Standorte eines Typs. Wähle die Standorte einzeln oder per Umschaltklick auf der Karte. +1, +5 und +15 gelten insgesamt. Max. füllt bezahlbare Plätze. Die kürzeste Schlange beginnt, jedes Gebäude hat 15 Plätze. Setze einen gemeinsamen Sammelpunkt.
- **Aufstellung · Über Flanke angreifen** marschiert über den ersten Punkt und rückt von dort kämpfend aufs zweite Ziel vor. Bewaffnete Gegner haben Vorrang. Feindliche Bauern und Priester sind ebenfalls Ziele. Ein gewöhnlicher Marsch ermöglicht den Rückzug.
- **Bauen · Land** lässt dich zwei Ecken antippen oder mit der Maus einen Bereich aufziehen. Auf dem Handy kurz halten und ziehen. Prüfe die Vorschau und bestätige. Jede Seite darf bis zu etwa 124 m lang sein. Pro Rodung sind bis zu 128 Bäume möglich. Die Bauern arbeiten die Stellen ab. Nach Abschluss werden die Änderungen gemeinsam sichtbar. Ebnen übernimmt die Höhe der Mitte. Einzeln bleibt verfügbar.
- **Bauen · Dorf** enthält Sägewerk und Bergwerk. Holz bzw. Stein bringen dort zwei Einheiten mehr pro Lieferung. Die Anzeige prüft die Umgebung auf Quellen. Ein Bergwerk kann auf Hochland ein neues Vorkommen erschließen. Lagerhäuser nehmen alle drei Waren an. Marktstände und Windmühlen sind neu baubar. Im Lazarett erholen sich verwundete Truppen nach dem Kampf.
- **Forschung** ergänzt Fuhrwerke, Kornspeicher, Baukräne, Wundversorgung, Landwehr und Pferdezucht.

Mit `node tests/scale.mjs 10000 render` prüfst du drei simulierte Sekunden auf freiem Gelände mit 10.000 Einheiten pro Seite, die Vorbereitung der Grafikdaten und die Größe eines Spielstands. Dieser Test misst weder Netzwerklatenz noch Bildrate. Bei großen Welten begrenzen Rechenzeit, Paketgröße und Speicher weiterhin die Onlinepartie.

## Spielen

- Die Startseite und `/welt.html` führen ins Dorf. Mit `/welt.html?frei=1` erkundest du das gleiche Tal ohne Siedlung oder Onlinezugriff.
- **Maus** · Linksklick wählt aus. Ziehe links einen Rahmen um die gewünschten Einheiten. Umschalt ergänzt die Auswahl. Doppelklick wählt den gleichen Typ im Bild. Rechtsklick auf den Boden bewegt die Gruppe, auf einen Feind greift sie an. Mit einem ausgewählten Ausbildungsgebäude setzt der Rechtsklick einen Sammelpunkt.
- **Touch** · Tippe zum Auswählen und dann auf ein Ziel. Zum Einrahmen halte kurz still und ziehe dann. Doppeltippen wählt den gleichen Typ im Bild.
- **Kamera** · Ziehe mit der mittleren Maustaste oder wische mit einem Finger. WASD oder Pfeiltasten bewegen die Kamera. Mausrad oder zwei Finger zoomen. Mit rechts ziehen oder zwei Finger drehen ändert den Blickwinkel. Q und E drehen, R und F neigen. H blendet die Bedienung aus.
- **Trupps** · Im Heer siehst du die Truppen im Bild oder auf Wunsch alle im Reich. Die Zahl im Befehlsmenü öffnet die Aufteilung nach Typ und vier Speicherplätze. Strg + 1 bis 9 speichert einen Trupp lokal für diese Welt. Die Zahl ruft ihn ab. Zweimal drücken oder Leertaste zeigt ihn auf der Karte.
- **Kampf** · Wachen helfen Verbündeten und kehren danach zurück. Angriff (X) mit Ziel am Boden startet einen Angriffsmarsch. Halt (G) verteidigt den aktuellen Standort. Beim normalen Marsch laufen die Truppen auch unter Beschuss weiter. Linie, Block und Keil ändern die Aufstellung. Unter Gerät kannst du Geschütze aufstellen, beschießen lassen und für den Transport einpacken.
- **Ausbildung** · Jedes Gebäude hat 15 Plätze in einer eigenen Warteschlange. Umschalt beim Ausbilden oder +5 beauftragt bis zu fünf passende Einheiten. Die Turmburg wächst mit dem Burgvorhof zur Hauptburg. Danach folgen Ringmauer und Zitadelle.
- **Flüsse** · Wähle eine Holzbrücke und tippe auf den Fluss. Bauern bauen vom Ufer aus. Jeder kann eine fertige Brücke benutzen. Ein Steinausbau macht sie breiter, schneller und haltbarer. Schicke bis zu acht Einheiten zu einem Transportschiff und wähle dann das Zielufer. Sinkt das Schiff, geht die Besatzung verloren. Handelsschiffe bringen bei Rundfahrten zwischen zwei verbundenen eigenen Häfen Stein.
- **Bauen** öffnet die Bauauswahl. Tippe auf den Boden und bestätige den Auftrag. Wähle für Mauern zwei Endpunkte. Mit Anheben, Abtragen und Ebnen gestalten die Bauern das Gelände. Mit Roden fällen sie einzelne Bäume. Der erste Bauer eines neuen Felds bleibt dort. In jedes neue Haus zieht ein Bauer ein.
- **Heer → Feldzug** bietet drei Szenarien und eine eigene Testliga. Unter **Rangliste** startet ihr ein Duell. Meldet euch mit zwei getrennten Browserprofilen oder Geräten auf derselben Instanz kampfbereit. Eine Person greift die andere an. Beide erhalten zehn Ritter. Schildwall schlägt Sturm, Sturm schlägt Flanke und Flanke schlägt Schildwall. Jeder Sieg bringt 25 Punkte, eine Niederlage kostet bis zu 15. Eine Partie läuft auch weiter, wenn der Tab geschlossen wird.
- Dein Einzelspieler-Dorf ist vor Angriffen geschützt. Die Simulation pausiert im Hintergrund. Nach einem Duell gelten 30 Sekunden Waffenruhe, danach ist eine erneute Anmeldung erforderlich.

## Dorfleben

Mit zwei Fingern über dem Weizenfeld oder dem Mausrad über dem Markt kannst du bis zu den Figuren zoomen. Mit dem Augensymbol oder H blendest du das Menü aus. Bewegungen und Lasten der Bauern folgen ihrem aktuellen Auftrag. Obstbäume, Gärten, Verkaufsstände mit Händlern und Hühner sind Kulisse. Sie liefern keine zusätzlichen Rohstoffe und ändern die Wegfindung nicht.

## Gemeinsam spielen

Unter **Mitspielen** wählst du eine freie Welt oder ein gemeinsames Reich. Teile den Einladungslink mit bis zu drei weiteren Personen. Die Welten sind von deinem privaten Browser-Spielstand getrennt. Behandle den Link vertraulich. Über **Letzte Partie öffnen** kehrst du im selben Browser zurück.

- **Freie Welt** gibt jeder Person ein eigenes Dorf an einem von acht verteilten Startorten. Du kannst direkt anfangen. Andere können beitreten und deine Siedlung auch in deiner Abwesenheit angreifen, solange die Welt läuft. Die vier Plätze bleiben an die jeweiligen Browserprofile gebunden. Ohne aktive Person ruht die Simulation. Es gibt kein Pflichtziel oder Zeitlimit.
- **Gemeinsames Reich** teilt ein Dorf, Befehle und Vorräte. Nach 18 Sekunden ohne Verbindung wird ein Platz für einen neuen Mitspieler frei.
- **Bauen** setzt einen Entwurf am gewählten Punkt. In der Gesamtansicht zoomst du dabei direkt zum Bauplatz. Bestätige den Auftrag. Unter Bauen kannst du den Bautrupp und den Zielort aufrufen. Erst bei Ankunft beginnt die Arbeit. Wenn alle beteiligten Bauern fallen, wird der Auftrag abgebrochen und das Material erstattet.
- **Dorfzentren** sind Abgabestellen und bilden Bauern aus. Wähle eine Burg für Ringmauer und Zitadelle. Bauern können mit Getriebebau direkt ein Feldkatapult errichten. Denkmäler beschleunigen Bau und Ernte in der Nähe. Ein Weltwunder halbiert die Ausbildungszeit.
- **Jagd und Fischerei**. Tippe auf Wild für die Jagd. Für einen Berglöwen brauchst du zwei Bauern. Unter Bauen findest du den Hafen und den nächsten Fischgrund. Am flachen Ufer baust du einen Steg und dort Fischerboote.
- Wähle im **Heer** eine Einheit und tippe auf ein fremdes Gebäude, eine Truppe oder ein Boot. Mit der Karte findest du die anderen Reiche. Auf der Höhe haben Fernkämpfer einen Reichweitenvorteil.

Der Server verwaltet Ressourcen, Zeit und Fortschritt über `game/bund.ts`. Die kompakte Datei `game/plateau.js` enthält den historischen Startzustand. Mit `node scripts/terrain.mjs` erzeugst du die vier Geländeabschnitte für den Server neu. Wasser und begehbare Flächen sind über die gesamte Karte abgebildet. Außerhalb des Mittelteils interpoliert der Server die Höhen im Abstand von neun Metern. Verwende für einen gemeinsamen Internetserver HTTPS. Nur der lokale Entwicklungshost funktioniert auch über HTTP.

## Vom Weiler zur Festung

- **Forschung** zeigt drei Zweige mit Voraussetzungen. Die Aufträge laufen im jeweiligen Gebäude. Ein Gebäude führt bis zu 15 Aufträge nacheinander aus. Verschiedene Gebäude arbeiten parallel.
- **Kanonenturm**. Baue Kaserne und Schmiede. Erforsche Stadtrecht in der Burg und Federstahl in der Schmiede. Baue die Universität und vergib in der Burg das Kronrecht. Erforsche in der Universität zuerst Schwarzpulver, danach Geschützguss. Wähle einen Wachturm und rüste ihn nach.
- **Vorhof**. Nach Mauerwerk an der Universität kannst du an der Burg den Vorhof ausbauen. Er erhöht die Haltbarkeit und verdoppelt die Salve.
- **Mauerbogen**. Tippe auf die beiden Enden, dann auf **Biegen** und auf die Mitte des gewünschten Bogens. Materialbedarf und Bauzeit richten sich nach den tatsächlichen Segmenten.
- **Belagerung**. Getriebebau in der Schmiede ermöglicht die Werkstatt. Für den Tribok brauchst du außerdem Kronrecht und Gegengewicht. Ein Katapult feuert auch auf Rädern. Den Tribok musst du aufbauen. Wähle **Ziel beschießen** und tippe in den Reichweitenkreis. Zum Weiterziehen wähle **Abbauen**.
- **Gefecht**. Im Feldzug warten zwei Verteidigungsszenarien und ein Angriff auf das feindliche Lager. Mauern, Türme und eigene Truppen wirken im Kampf. Anschließend kehren die Truppen zurück und Schäden werden repariert. Nur in den separaten Ranglistenduellen kämpfen beide Seiten mit standardisierten Truppen.

## Lokal starten

Du brauchst Node.js ab Version 24 und npm. Führe im Projektordner `npm install` und dann `npm run dev` aus. Öffne die angezeigte lokale Adresse. Für eine Produktionsvorschau nutze `npm run build` und `npm start`. Der Server bindet standardmäßig an die lokale Adresse. Statisches Hosting allein unterstützt die Liga nicht.

## Spielstände und Grenzen

Solo-Siedlung und persönlicher Zugangsschlüssel zur Liga liegen im Browserprofil. Es gibt keine Kontowiederherstellung. Wer die Browserdaten löscht, verliert seinen Zugang. Alte Spielstände bleiben unberührt. Die Rangliste zeigt automatisch erzeugte Namen. Die Testliga ist vom kooperativen Ausbau und den Belagerungen getrennt. Die Liga verwendet eine gemeinsame Datenbankzeile für höchstens 600 Profile. Unbenutzte Besucherplätze werden nach einem Tag freigegeben. Der Prototyp ist für kleine Gruppen gedacht und bietet keinen Schutz gegen Mehrfachkonten.

Der lokale Server legt die Datei `worlds.sqlite` im Verzeichnis `~/.falkenfurt` an. Mit `FALKENFURT_DATA` kannst du ein anderes Verzeichnis außerhalb des Webprojekts wählen. Sichere die Datenbank bei gestopptem Server und veröffentliche keine Datenbankdateien oder Zugangsschlüssel.

## Entwicklung

`public/welt/` enthält Landschaft, Steuerung, WebGL- und Software-Renderer sowie die Anbindung der Dorfmechanik aus `public/tal/`. `game/crown.ts` berechnet die Ligaduelle auf dem Server. `app/api/match/route.ts` benutzt den lokalen SQLite-Adapter aus `database.mjs`. Mit `npm test` prüfst du Terrain, Kameras, Bauern, Bauaufträge und Ligawertung sowie die bisherigen Simulationsmodule.

## Lizenz

Eigenständiger Spielcode und die für Falkenfurt erzeugten Spielgrafiken in diesem Repository stehen unter der [MIT-Lizenz](LICENSE), soweit Rechte daran bestehen. Die Grafiken wurden mit Unterstützung generativer Bildwerkzeuge erstellt. Externe Abhängigkeiten unterliegen ihren eigenen Lizenzen. Dieses unabhängige Projekt enthält keine Spieldateien kommerzieller Vorbilder.


