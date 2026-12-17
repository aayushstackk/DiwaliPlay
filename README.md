# DiwaliPlay for Windows

The game is stored inside the app. Login codes, scores and admin data still use the online server, so an internet connection is needed to play.

## Install

Run `release\DiwaliPlay Setup 2.3.0.exe`.

While the app is open it visits the server every 10 minutes, so that the free Render server does not go to sleep.

## If the game lags

On a laptop with two graphics cards, open Settings > System > Display > Graphics, add `DiwaliPlay.exe` and choose **High performance**.

## Keys

- `F11`: full screen on or off
- `F5`: reload
- `Ctrl+Shift+Q`: close the app (asks for the passcode in kiosk mode)
- `Ctrl+Shift+K`: kiosk mode

The admin page is at `/admin`, reached the same way as in the web game.

## Kiosk mode

Press `Ctrl+Shift+K` and choose a passcode. The app then starts when you sign in to Windows, restarts if it closes or crashes (at most 5 times in 5 minutes), and blocks the Windows key, Alt+Tab, Alt+Esc, Alt+F4 and Ctrl+Esc.

- Ctrl+Alt+Del still works. Windows does not allow it to be blocked.
- For start after a power cut, Windows must sign in by itself.
- Turn kiosk mode off before updating or uninstalling.
- Forgot the passcode: press Ctrl+Alt+Del, open Task Manager, end the hidden `Windows PowerShell` tasks first and then DiwaliPlay, and delete `%APPDATA%\DiwaliPlay\kiosk.json`.

## Change and rebuild

```
npm install
npm test
npm start          # try it
npm run build:exe  # make the installer
```

The game screens are in `src`, the Windows parts in `electron`.

## Not included

- Fonts still load from Google, so offline they fall back to standard fonts.
