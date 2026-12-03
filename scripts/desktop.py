"""Cross-build the two desktop apps using only the Go standard library."""
from pathlib import Path
import os
import subprocess

root = Path(__file__).resolve().parents[1]
out = root / "out"
out.mkdir(exist_ok=True)
resource = root / "radwetter_windows_amd64.syso"
if resource.exists():
    raise SystemExit(f"Bitte vorhandene Ressourcendatei zuerst verschieben: {resource}")

compiler = os.environ.get("RADWETTER_WINDRES", "x86_64-w64-mingw32-windres")
for target, name, flags in [
    ("linux", "Radwetter-Linux-x64", "-s -w"),
    ("windows", "Radwetter-Windows-x64.exe", "-s -w -H=windowsgui"),
]:
    env = dict(os.environ, GOOS=target, GOARCH="amd64", CGO_ENABLED="0")
    if target == "windows":
        try:
            subprocess.run([compiler, "-i", "radwetter.rc", "-o", str(resource)],
                           cwd=root / "scripts", check=True)
            subprocess.run(["go", "build", "-trimpath", "-buildvcs=false", "-ldflags", flags,
                            "-o", str(out / name), "."], cwd=root, env=env, check=True)
        finally:
            resource.unlink(missing_ok=True)
    else:
        subprocess.run(["go", "build", "-trimpath", "-buildvcs=false", "-ldflags", flags,
                        "-o", str(out / name), "."], cwd=root, env=env, check=True)
