# Übergabe für Codex

Die Web-App wird direkt in dist gepflegt. Dort sind app.js für Tagesdaten, Kalender und Orte sowie comparison.js für den Jahresvergleich maßgeblich. Alle Plattformen verpacken dieselben Dateien. Datumsgrenzen gelten für die Zeitzone des gewählten Orts. Bei API-Ausfällen die Kennzeichnung von Beispieldaten, Cache und fehlenden Werten erhalten. Open-Meteo stellt Forecast-, Archive- und Geocoding-Endpunkte bereit.

Die Build-Befehle, Voraussetzungen und Übergabeschritte stehen in README.md. Vor einer Auslieferung APK-Signatur, Zielarchitektur, gespeicherte Orte nach Neustart und den 29. Februar im Archiv prüfen. Echte Android-Updates brauchen denselben Release-Schlüssel und einen erhöhten versionCode. Schlüssel gehören außerhalb von Git.

Das ursprüngliche private Sites-Projekt bleibt unabhängig. Dieses Paket ist für das neu anzulegende GitHub-Repository vorbereitet. Der optionale GitHub-Pages-Workflow veröffentlicht nur dist. Es gibt keine Zugangsdaten oder bestehende Git-Remote-Konfiguration in der Übergabe.
