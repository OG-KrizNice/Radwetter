package main

import (
	"embed"
	"fmt"
	"io/fs"
	"net"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"time"
)

//go:embed dist/*
var assets embed.FS

func browser() (string, error) {
	names := []string{"microsoft-edge", "google-chrome", "chromium", "chromium-browser", "brave-browser"}
	if runtime.GOOS == "windows" {
		names = nil
		for _, root := range []string{"ProgramFiles(x86)", "ProgramFiles", "LOCALAPPDATA"} {
			if dir := os.Getenv(root); dir != "" {
				for _, path := range []string{"Microsoft/Edge/Application/msedge.exe", "Google/Chrome/Application/chrome.exe"} {
					names = append(names, filepath.Join(dir, path))
				}
			}
		}
	}
	for _, name := range names {
		if path, err := exec.LookPath(name); err == nil {
			return path, nil
		}
	}
	return "", fmt.Errorf("Radwetter benötigt Edge, Chrome oder Chromium.")
}

func run() error {
	browserPath, err := browser()
	if err != nil {
		return err
	}
	folder, err := os.UserConfigDir()
	if err != nil {
		return err
	}
	folder = filepath.Join(folder, "Radwetter")
	if err = os.MkdirAll(folder, 0700); err != nil {
		return err
	}
	// A stable local origin keeps saved places across launches and upgrades.
	const address = "127.0.0.1:48971"
	listener, err := net.Listen("tcp4", address)
	if err != nil {
		return fmt.Errorf("Radwetter ist bereits geöffnet oder der lokale Port 48971 ist belegt.")
	}
	defer listener.Close()
	files, err := fs.Sub(assets, "dist")
	if err != nil {
		return err
	}
	server := http.Server{Handler: http.FileServer(http.FS(files)), ReadHeaderTimeout: 5 * time.Second}
	go server.Serve(listener)
	defer server.Close()
	args := []string{"--user-data-dir=" + filepath.Join(folder, "Browserprofil"), "--no-first-run", "--no-default-browser-check", "--disable-background-mode", "--app=http://" + address + "/"}
	if runtime.GOOS == "linux" {
		args = append(args, "--class=radwetter")
	}
	command := exec.Command(browserPath, args...)
	if err := command.Start(); err != nil {
		return err
	}
	setWindowIcon(command.Process.Pid)
	return command.Wait()
}
func main() {
	if err := run(); err != nil {
		showError(err)
		os.Exit(1)
	}
}
