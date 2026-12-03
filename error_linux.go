package main

import (
	"fmt"
	"os"
	"os/exec"
)

func showError(err error) {
	fmt.Fprintln(os.Stderr, err)
	_ = exec.Command("zenity", "--error", "--title=Radwetter", "--text="+err.Error()).Run()
}

func setWindowIcon(_ int) {}
