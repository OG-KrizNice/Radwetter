# Radwetter

## Kurzbeschreibung

**Deutsch:** Radwetter hilft bei der Tourenplanung. Es zeigt Wetter und Tagesverlauf für gespeicherte Orte, bietet ein Zehnjahresarchiv und vergleicht Prognosestände für einen ausgewählten Tourtag. Die Beobachtungsstände werden lokal auf dem Gerät gespeichert. Wetterhinweise geben praktische Empfehlungen zu Regen, Nebel, Wind und Kleidung.

**English:** Radwetter helps you plan cycling trips. It shows the weather and daily forecast for saved places, includes a ten-year archive, and tracks forecast snapshots for a selected trip date. Observation snapshots are stored locally on your device. Weather tips provide practical guidance about rain, fog, wind, and clothing.

![Kurze Vorschau der Wetterübersicht und des animierten Regenradars in Radwetter](docs/radwetter-vorschau.gif)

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

Die aktuellen Pakete stehen im [GitHub-Releasebereich](https://github.com/OG-KrizNice/Radwetter/releases). Für Windows wird Edge oder Chrome benötigt. Eine Android-APK wird veröffentlicht, sobald GitHub Actions mit dem dauerhaften Schlüssel und dem geprüften Zertifikat bauen kann.

## Android-Widgets

Im Android-Startbildschirm unter **Widgets → Radwetter** stehen **Heute (2 × 2)** und **Heute + 3 Tage (5 × 2)** bereit. In Radwetter den gewünschten Ort auswählen und in den Einstellungen **Aktuellen Ort für Widgets speichern** antippen. Beide Widgets nutzen diesen festen Ort unabhängig von der späteren Ortsauswahl in der App. Ohne Änderung gilt Wolfsburg. Android entscheidet, wann die angeforderte Aktualisierung (alle 30 Minuten) tatsächlich ausgeführt wird.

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
