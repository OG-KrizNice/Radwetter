# Radwetter

Mobiles Tourenwetter mit gespeicherten Orten, Tagesverlauf, Zehnjahresarchiv und Jahresvergleich. Diese Übergabe enthält den veröffentlichten Web-Stand aus Commit `53b971271d271a6c059e4d036257bb957110ea38`, zusätzlich ein iPhone-Icon im HTML und die Plattformpakete. Die Oberfläche kommt für alle Plattformen aus `dist/`.

## Heute Abend mit Codex starten

1. ZIP entpacken und den Ordner **Radwetter** in Codex öffnen. Die bereits gebauten Programme liegen in **out**.
2. Auf GitHub das gewünschte leere Repository anlegen. Für den kostenlosen Pages-Weg ein öffentliches Repository verwenden. Für die reinen Desktop- und Android-Builds ist auch ein privates Repository geeignet.
3. Diesen Auftrag mit der tatsächlichen Repository-URL an Codex geben.

> Lies README.md und AGENTS.md. Initialisiere diesen Ordner als Git-Repository mit dem Branch main. Prüfe, dass nur Quellen und Build-Konfigurationen erfasst werden. Verbinde mein leeres GitHub-Repository [URL einsetzen] als origin, committe und pushe den Projektstand. Starte den Workflow „Radwetter bauen“ und prüfe seine Artefakte.

Unter **Actions → Radwetter bauen → Run workflow** lassen sich Pakete auch manuell bauen. Das Ergebnis heißt **Radwetter-Pakete**. Tags wie `v1.0.1` starten ebenfalls einen Build. Der Workflow erstellt Download-Artefakte im Lauf. Die vorgebauten Dateien unter `out/` sind per .gitignore ausgeschlossen.

## Vorbereitete Programme

| Plattform | Datei in out | Start |
|---|---|---|
| Android 8 oder neuer | Radwetter-Test.apk | Auf dem Pixel öffnen. Android kann die Erlaubnis zur Installation für diese Download-App abfragen. |
| Windows x64 | Radwetter-Windows-x64.exe | Direkt per Doppelklick starten. Edge oder Chrome wird für das App-Fenster benötigt. Die EXE hat keine Windows-Herausgebersignatur. |
| Linux x86-64 | Radwetter-Linux-x64.tar.gz | Entpacken, dann `./Radwetter-Linux-x64` starten. Ein im PATH verfügbares Edge, Google Chrome, Chromium oder Brave und eine grafische Sitzung sind erforderlich. |

System-WebView auf Android aktuell halten. Die Windows- und Linux-Programme enthalten alle Oberflächendateien und starten einen lokalen HTTP-Server auf 127.0.0.1:48971, solange das App-Fenster läuft. Der Browser verwendet ein eigenes Radwetter-Profil im Konfigurationsordner des Benutzers. Für neue Wetterwerte und die vollständige Ortssuche ist Internet nötig. Web-App, Test-APK und persönliche APK speichern ihre Ortslisten und ihren Cache jeweils separat.

## iPhone und iPad

Für den eigenen Zugang lässt sich der bestehende private Radwetter-Link in Safari verwenden. Für eure Gruppe kann die identische Oberfläche kostenlos als statische Website in einem öffentlichen GitHub-Repository laufen.

1. Im Repository unter **Settings → Pages → Build and deployment → Source** die Option **GitHub Actions** wählen.
2. **Actions → iPhone-Web-App auf GitHub Pages veröffentlichen → Run workflow** ausführen. Dieser Schritt veröffentlicht den Inhalt von dist öffentlich. Er läuft ausschließlich auf manuellen Aufruf.
3. Die HTTPS-Adresse aus dem erfolgreichen Deployment auf dem iPhone in Safari öffnen. **Teilen → Zum Home-Bildschirm** wählen, soweit angeboten **Als Web-App öffnen** aktivieren und **Hinzufügen** antippen. Die Adresse könnt ihr auch für Android verwenden.
4. Nach Änderungen den Pages-Workflow erneut ausführen.

Dafür benötigt ihr weder IPA noch Apple-Entwicklermitgliedschaft. Für native Tests auf eigenen Geräten ist auch ein kostenloses Personal Team in Xcode auf dem Mac möglich. Das dabei ausgestellte Bereitstellungsprofil gilt sieben Tage. Für die Gruppe ist die Web-App einfacher.

[Apple – Web-App auf dem iPhone](https://support.apple.com/de-de/guide/iphone/iph42ab2f3a7/ios) · [Apple – kostenlose Entwicklerkonten](https://developer.apple.com/help/account/basics/about-your-developer-account/)

## Lokal entwickeln und bauen

Für die Web-Oberfläche reicht Python 3. Im Projektordner `python -m http.server 3000 --bind 127.0.0.1 --directory dist` starten und http://127.0.0.1:3000 öffnen. Die Dateien in dist sind die direkt gepflegten Quellen.

**Desktop** benötigt Python 3 und den Go-Compiler ab 1.22 im PATH. Mit `python scripts/desktop.py` entstehen Windows- und Linux-x64 in einem Durchgang. Es gibt keine externen Go-Module.

**Android** benötigt Python 3, JDK 17 oder neuer, Android SDK Platform 35 und Build Tools 35.0.0. Im SDK Manager von Android Studio installieren oder mit `sdkmanager "platforms;android-35" "build-tools;35.0.0"` beziehen. JAVA_HOME auf das JDK und ANDROID_HOME auf den SDK-Ordner setzen. `python scripts/android.py` erstellt eine installierbare Test-APK und prüft ihre Signatur. Das Skript nutzt die Android-SDK-Werkzeuge direkt.

**Für dauerhafte Android-Updates** vor dem ersten Verteilen einen persönlichen Signierschlüssel anlegen und samt Passwort sicher außerhalb des Repositorys sichern, etwa mit:

    keytool -genkeypair -storetype PKCS12 -keystore radwetter-release.p12 -alias radwetter -keyalg RSA -keysize 3072 -validity 10000

RADWETTER_KEYSTORE auf den absoluten Schlüsselpfad und RADWETTER_PASSWORD auf das Passwort setzen. `python scripts/android.py --release` erzeugt out/Radwetter.apk mit der Paket-ID de.radwetter.app. Für CI die Datei Base64-kodiert als Repository-Secret RADWETTER_KEYSTORE_BASE64 und das Passwort als RADWETTER_PASSWORD hinterlegen. Beispiel zum Kodieren mit Python: `python -m base64 path/to/radwetter-release.p12`. Den Inhalt nur in die Secrets-Eingabe übernehmen. Bei Updates android:versionCode und android:versionName im Manifest erhöhen und denselben Schlüssel weiterverwenden.

Die beiliegende Test-APK hat die separate Paket-ID de.radwetter.app.test und einen Testschlüssel. Die persönliche Version kann daneben installiert werden. Bei jedem frischen CI-Lauf ohne Release-Secrets entsteht ein eigener Testschlüssel. Eine Test-APK mit anderem Schlüssel kann eine vorhandene Testinstallation erst nach deren Deinstallation ersetzen. Dabei gehen deren lokale Daten verloren.

## Prüfstand der Übergabe

Android-APK gebaut, Signaturen v2/v3 geprüft, Start-Activity und eingebettete Assets kontrolliert. Windows-x64-EXE und Linux-x64-Programm kompiliert. Der Linux-Test hat Start und Ende des lokalen Servers sowie die Ausgabe von index.html und comparison.js mit einem Test-Browserprozess geprüft. Interaktive Geräteprüfungen, die neuen GitHub-Workflows sowie eine erneute Live-Wetterprüfung stehen aus. Empfohlener Abnahmelauf: Ort speichern, App neu öffnen, einen Archivtag auswählen, Jahresvergleich öffnen und Datenanzeige bei Netzunterbrechung prüfen.
