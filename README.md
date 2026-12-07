# Radwetter

## Kurzbeschreibung

**Deutsch:** Radwetter hilft bei der Tourenplanung. Es zeigt Wetter und Tagesverlauf für gespeicherte Orte, bietet ein Zehnjahresarchiv und vergleicht Prognosestände für einen ausgewählten Tourtag. Die Beobachtungsstände werden lokal auf dem Gerät gespeichert. Wetterhinweise geben praktische Empfehlungen zu Regen, Nebel, Wind und Kleidung.

**English:** Radwetter helps you plan cycling trips. It shows the weather and daily forecast for saved places, includes a ten-year archive, and tracks forecast snapshots for a selected trip date. Observation snapshots are stored locally on your device. Weather tips provide practical guidance about rain, fog, wind, and clothing.

![Kurze Vorschau der Wetterübersicht und des animierten Regenradars in Radwetter](docs/radwetter-vorschau.gif)

## Release 1.3.5

- Die Vorhersage startet mit den nächsten drei Tagen. Für morgen und die nächsten drei Tage gibt es Wetterdetails zu vier Uhrzeiten.
- Gespeicherte Prognosestände je Tageszeit als Tabelle oder Temperaturdiagramm vergleichen. Tourdatum und Abrufzeit sind getrennt beschriftet.
- Seitlich zwischen den Hauptansichten wischen und den Kopfzeilenverlauf in den Einstellungen ein- oder ausschalten.
- Beim Drehen unter Android bleiben der geöffnete Tab und das gewählte Tourdatum erhalten.

## Release 1.3.4

- 45 Farbpaletten mit deutschen Originalnamen und je einer hellen und dunklen Variante. **System** folgt im Radwetter-Standarddesign der Geräteeinstellung.
- In der Beobachtung werden Prognosestände nur auf Knopfdruck gespeichert. Jeder Stand lässt sich einzeln löschen.
- Das Regenradar zeigt die Zeit wieder mit dem korrekten Trennpunkt an.

## Release 1.3.3

- Alle Ansichten sind über das ausklappbare Menü links oben erreichbar. Der Menübutton bleibt auch bei eigenen hellen Designs sichtbar.
- Die Beobachtung zeigt das gewählte Tourdatum und speichert Vergleichswerte für **07:00, 12:00, 17:00 und 22:00 Uhr** in Ortszeit.
- Ein höhenverstellbares Android-Wetterwidget mit Uhr, Systemfarben und zusätzlichen Vorhersagedetails ersetzt die zwei bisherigen Widget-Typen.

## Release 1.3.2

- Das Standarddesign enthält die neuen Radwetter-Paletten für **Hell** und **Dunkel**.
- Mit **System** folgt Radwetter der hellen oder dunklen Darstellung des Geräts. Eigene Design-JSONs können in den Einstellungen importiert werden.

## Release 1.2.4

- **Regenradar** mit automatisch laufender Zeitleiste, Pause und Ortszeit. Der Kartenausschnitt startet auf Stufe 14 und lässt sich auf Umgebung (12) oder Region (10) erweitern.
- Gespeicherte Orte lassen sich direkt in der Wetterübersicht wechseln.
- Dezente Farbverläufe in Kopfzeile und Hintergrund. Das Fahrradlogo behält auch bei schmalen Fenstern seine Form.

## Release 1.2.1

- Neuer Tab **Beobachtung**: Ort und Tourdatum auswählen, Prognosestände beim Öffnen oder manuellen Aktualisieren speichern und die Werte für Morgen, Mittag und Abend vergleichen.
- Stündliche Übersicht mit Temperatur, Niederschlag, Regenwahrscheinlichkeit, Wind und Böen.
- Wetterabhängige Tourhinweise auf der Startseite.
- Die Prognosebeobachtung reicht bis zu 16 Tage in die Zukunft; gespeichert werden nur unterschiedliche Prognosestände.
- Wetter-Icons in der Beobachtung werden korrekt als Symbole angezeigt.
- Die APK im GitHub-Release trägt den Namen `Radwetter.apk`.

## Programme herunterladen

Die aktuellen Pakete für Windows, Linux und Android stehen im [GitHub-Releasebereich](https://github.com/OG-KrizNice/Radwetter/releases). Für Windows wird Edge oder Chrome benötigt.

## Android-Widgets

Im Android-Startbildschirm gibt es unter **Widgets → Radwetter** ein Wetterwidget. Es startet bei **5 × 1** mit Uhr, Datum und aktuellem Wetter. Bei **5 × 2** zeigt es zusätzlich zwei Vorhersagetage. Bei **5 × 3** kommen ein dritter Tag sowie Regenwahrscheinlichkeit und Wind dazu. Die verfügbaren Größen hängen vom Raster des Launchers ab. Auf Android 12 und neuer nutzt das Widget die Systemfarben mit leicht durchscheinendem Hintergrund.

In der App lässt sich über **Aktuellen Ort für Widgets speichern** ein fester Wetterort auswählen. Ohne Änderung gilt Wolfsburg. Android entscheidet, wann die angeforderte Aktualisierung (alle 30 Minuten) tatsächlich ausgeführt wird.

Andere Android-Apps können die Wetterübersicht mit einem `ACTION_VIEW`-Intent für `radwetter://weather/today` öffnen. Das setzt voraus, dass die andere App benutzerdefinierte Links unterstützt.

## Lokal starten und bauen

Die Web-Oberfläche liegt in `dist/`. Zum lokalen Anzeigen Python 3 verwenden:

```text
py -3 -m http.server 3000 --bind 127.0.0.1 --directory dist
```

Desktop-Builds benötigen Go 1.22 oder neuer und Python 3:

```text
py -3 scripts/desktop.py
```

Android-Builds benötigen JDK 17 oder neuer, Android SDK Platform 35 und Build Tools 35.0.0:

```text
py -3 scripts/android.py
```

Das erzeugt `out/Radwetter-Test.apk`. Für dauerhafte Android-Updates muss die Release-APK mit demselben privaten Signierschlüssel gebaut werden. Den Schlüssel und das Passwort außerhalb des Git-Repositories aufbewahren. Für GitHub Actions die Secrets `RADWETTER_KEYSTORE_BASE64` und `RADWETTER_PASSWORD` sowie die Variable `RADWETTER_CERT_SHA256` mit dem Fingerabdruck der bisherigen APK hinterlegen. Bei Bedarf `RADWETTER_ALIAS` und `RADWETTER_PACKAGE_ID` an die bisherige Installation anpassen.

GitHub Actions baut alle Plattformpakete. Für eine Veröffentlichung den Workflow **Radwetter bauen** auf `main` starten und **GitHub-Release veröffentlichen** aktivieren.

## Designs
Unter **Einstellungen** kann eine **Design-JSON** aus dem gemeinsamen
Design-Editor importiert, zur Sammlung hinzugefuegt und ausgewaehlt werden.
**Hell**, **Dunkel** und **System** sind fuer das Standarddesign und Importe
verfuegbar. **×** entfernt nur das gerade ausgewaehlte importierte Design.
Die optionalen Kopfzeilenverlaeufe gelten pro Palette.
Die 45 mitgelieferten [Canva-Farbpaletten](https://www.canva.com/de_de/lernen/schoene-farbpaletten-und-farbkombinationen/) lassen sich unter **Design** auswählen und anschließend auf **Hell** oder **Dunkel** einstellen.
Die Android-App faerbt Status- und Navigationsleiste passend zur Palette
und waehlt dafuer ein helles oder dunkles System-Icon. Die Widgets behalten
ihr eigenes Layout und ihren gespeicherten Ort.

Die Design-Sammlung ist lokal und unabhaengig von Wetterdaten, Orten und
Beobachtungsstaenden. Das optionale Skript scripts/test-theme.cjs testet
Import, Umschalten, Farbverlaeufe, Fehlerfaelle und erneutes Laden mit
Playwright und Chrome. Es ist keine Laufzeitabhaengigkeit.

## 1.3.0: Sprachen und Symbole
Deutsch bleibt Standard. In Einstellungen > Sprache stehen auch Englisch,
Chinesisch (vereinfacht), Hindi, Spanisch, Arabisch (rechts nach links),
Franzoesisch, Bengalisch, Portugiesisch, Indonesisch und Russisch zur Auswahl.
Uebersetzt sind Navigation, zentrale Einstellungen und Wetterbegriffe.
Nicht alle dynamischen Hinweise und nativen Widget-Texte sind uebersetzt.
Die Ortsdaten, bereits gespeicherten Beobachtungen und Designs bleiben
beim Sprachwechsel und beim Update am gleichen Speicherort.

Android 13+ unterstuetzt das einfarbige thematisierte Launcher-Icon.
Die Wetter-Widgets behalten ihren bestehenden Wetterort und bekommen das
Fahrradzeichen in der Kopfzeile. Radwetter versendet keine Benachrichtigungen.

Der bestehende Update-Knopf prueft das stabile GitHub-Release.
Windows/Linux werden am bisherigen Ort ersetzt; Android kann eine mit
demselben Zertifikat signierte APK als Update installieren.
