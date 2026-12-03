"""Cross-build the two desktop apps using only the Go standard library."""
from pathlib import Path
import os
import subprocess

root = Path(__file__).resolve().parents[1]
out = root / "out"
out.mkdir(exist_ok=True)
for target, name, flags in [
    ("linux", "Radwetter-Linux-x64", "-s -w"),
    ("windows", "Radwetter-Windows-x64.exe", "-s -w -H=windowsgui"),
]:
    env = dict(os.environ, GOOS=target, GOARCH="amd64", CGO_ENABLED="0")
    subprocess.run(["go", "build", "-trimpath", "-buildvcs=false", "-ldflags", flags,
                    "-o", str(out / name), "."], cwd=root, env=env, check=True)
