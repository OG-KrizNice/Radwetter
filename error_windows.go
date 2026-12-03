package main

import (
	"syscall"
	"time"
	"unsafe"
)

func setWindowIcon(pid int) {
	go func() {
		user := syscall.NewLazyDLL("user32.dll")
		kernel := syscall.NewLazyDLL("kernel32.dll")
		module, _, _ := kernel.NewProc("GetModuleHandleW").Call(0)
		load := user.NewProc("LoadImageW")
		big, _, _ := load.Call(module, 1, 1, 32, 32, 0x8000)
		small, _, _ := load.Call(module, 1, 1, 16, 16, 0x8000)
		if big == 0 || small == 0 {
			return
		}
		var found bool
		windowPID := user.NewProc("GetWindowThreadProcessId")
		visible := user.NewProc("IsWindowVisible")
		post := user.NewProc("PostMessageW")
		callback := syscall.NewCallback(func(window, _ uintptr) uintptr {
			var owner uint32
			windowPID.Call(window, uintptr(unsafe.Pointer(&owner)))
			shown, _, _ := visible.Call(window)
			if owner == uint32(pid) && shown != 0 {
				post.Call(window, 0x80, 0, small)
				post.Call(window, 0x80, 1, big)
				found = true
			}
			return 1
		})
		windows := user.NewProc("EnumWindows")
		for attempt := 0; attempt < 50 && !found; attempt++ {
			windows.Call(callback, 0)
			time.Sleep(200 * time.Millisecond)
		}
	}()
}

func showError(err error) {
	msg, _ := syscall.UTF16PtrFromString(err.Error())
	title, _ := syscall.UTF16PtrFromString("Radwetter")
	syscall.NewLazyDLL("user32.dll").NewProc("MessageBoxW").Call(0, uintptr(unsafe.Pointer(msg)), uintptr(unsafe.Pointer(title)), 16)
}
