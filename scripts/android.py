"""Build the bundled web app using JDK 17+ and Android SDK 35."""
import argparse
import os
from pathlib import Path
import re
import shutil
import subprocess
import tempfile
import zipfile

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument("--release", action="store_true", help="Use your permanent signing key")
args = parser.parse_args()
sdk = os.environ.get("ANDROID_HOME") or os.environ.get("ANDROID_SDK_ROOT")
if not sdk:
    raise SystemExit("ANDROID_HOME auf das installierte Android SDK setzen.")
sdk = Path(sdk)
tools = sdk / "build-tools/35.0.0"
platform = Path(os.environ.get("RADWETTER_ANDROID_JAR", sdk / "platforms/android-35/android.jar"))
android = ROOT / "android"
output = ROOT / "out" / ("Radwetter.apk" if args.release else "Radwetter-Test.apk")
output.parent.mkdir(exist_ok=True)
env = os.environ.copy()
if "JAVA_HOME" in env:
    env["PATH"] = str(Path(env["JAVA_HOME"]) / "bin") + os.pathsep + env["PATH"]

def run(name, *args):
    path = shutil.which(name, path=str(tools) + os.pathsep + env["PATH"])
    if not path:
        raise SystemExit(f"{name} fehlt. Bitte Android Build Tools 35.0.0 und JDK 17+ installieren.")
    subprocess.run([path, *map(str, args)], check=True, env=env)

if args.release:
    store = Path(env["RADWETTER_KEYSTORE"]).resolve()
    alias = env.get("RADWETTER_ALIAS", "radwetter")
    if not env.get("RADWETTER_PASSWORD"):
        raise SystemExit("RADWETTER_PASSWORD fehlt.")
else:
    store = Path(env.get("RADWETTER_TEST_KEYSTORE", Path.home() / ".android" / "radwetter-test.p12"))
    alias = "radwetter-test"
    env["RADWETTER_PASSWORD"] = "android"
    if not store.exists():
        store.parent.mkdir(exist_ok=True)
        run("keytool", "-genkeypair", "-storetype", "PKCS12", "-keystore", store,
            "-storepass:env", "RADWETTER_PASSWORD", "-alias", alias, "-keyalg", "RSA",
            "-keysize", "3072", "-validity", "10000", "-dname", "CN=Radwetter Test")

with tempfile.TemporaryDirectory() as tmp:
    work = Path(tmp)
    compiled = work / "resources.zip"
    apk = work / "unsigned.apk"
    classes = work / "classes"
    generated = work / "generated"
    classes.mkdir()
    generated.mkdir()
    run("aapt2", "compile", "--dir", android / "res", "-o", compiled)
    package_id = env.get("RADWETTER_PACKAGE_ID", "de.radwetter.app") if args.release else "de.radwetter.app.test2"
    if package_id not in {"de.radwetter.app", "de.radwetter.app.test2"}:
        raise SystemExit("Unbekannte Radwetter-Paket-ID.")
    variant = [] if package_id == "de.radwetter.app" else ["--rename-manifest-package", package_id]
    run("aapt2", "link", "-o", apk, "-I", platform, "--manifest", android / "AndroidManifest.xml",
        "-A", ROOT / "dist", "--java", generated, "--custom-package", "de.radwetter.app", *variant, compiled)
    run("javac", "--release", "8", "-encoding", "UTF-8", "-classpath", platform, "-d", classes,
        *android.rglob("*.java"), *generated.rglob("*.java"))
    run("d8", "--min-api", "26", "--lib", platform, "--output", work, *classes.rglob("*.class"))
    with zipfile.ZipFile(apk, "a") as archive:
        archive.write(work / "classes.dex", "classes.dex")
    aligned = work / "aligned.apk"
    run("zipalign", "-f", "4", apk, aligned)
    signed = work / "signed.apk"
    run("apksigner", "sign", "--ks", store, "--ks-key-alias", alias, "--ks-pass",
        "env:RADWETTER_PASSWORD", "--out", signed, aligned)
    if args.release:
        fingerprint = re.sub(r"[:\s]", "", env.get("RADWETTER_CERT_SHA256", "")).lower()
        if not re.fullmatch(r"[a-f0-9]{64}", fingerprint):
            raise SystemExit("RADWETTER_CERT_SHA256 muss den SHA-256-Fingerabdruck der bisherigen APK enthalten.")
        apksigner = shutil.which("apksigner", path=str(tools) + os.pathsep + env["PATH"])
        verification = subprocess.check_output(
            [apksigner, "verify", "--print-certs", str(signed)], text=True, env=env)
        certificates = re.findall(r"^Signer #\d+ certificate SHA-256 digest: ([a-fA-F0-9]{64})\s*$",
                                  verification, re.MULTILINE)
        if [cert.lower() for cert in certificates] != [fingerprint]:
            raise SystemExit("Die APK-Signatur passt nicht zur bisherigen Installation.")
        print("APK-Signatur stimmt mit dem hinterlegten Zertifikat überein.")
    else:
        run("apksigner", "verify", "--verbose", signed)
    shutil.copyfile(signed, output)
print(output)
