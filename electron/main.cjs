const { app, BrowserWindow, session, ipcMain, dialog, shell } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const { spawn } = require('node:child_process');
const { createKiosk } = require('./kiosk.cjs');
const { keepAwake } = require('./keepawake.cjs');
const { startServer } = require('./server.cjs');

// A fixed port keeps the saved settings (stored per address) between launches.
const PORT = 47831;
const ORIGIN = `http://127.0.0.1:${PORT}`;
const API_ORIGIN = process.env.API_ORIGIN || 'https://diwaliplay.onrender.com';

// Use the graphics card for drawing and hand tracking.
app.commandLine.appendSwitch('ignore-gpu-blocklist');
app.commandLine.appendSwitch('enable-gpu-rasterization');
app.commandLine.appendSwitch('force_high_performance_gpu');
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

let win = null;
let panel = null;
let kiosk = null;
let quitting = false;

// PowerShell cannot read inside the packed app, so the scripts are unpacked next to it.
const script = (name) => path.join(__dirname, name).replace('app.asar', 'app.asar.unpacked');
const exitFlag = () => path.join(app.getPath('userData'), 'clean-exit');

// The helper goes through launch.ps1: a direct child would end together with the app.
function startHelper(name, extra = []) {
  const args = ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-WindowStyle', 'Hidden', '-File', script('launch.ps1'),
    '-Script', script(name), '-AppId', String(process.pid), '-DataDir', app.getPath('userData'), ...extra];
  spawn('powershell.exe', args, { stdio: 'ignore', windowsHide: true }).on('error', (err) =>
    console.error(name, err.message)
  );
}

// Auto start, key blocking and restart only apply to the installed app.
// The helpers end by themselves once kiosk mode is off.
function applyKiosk() {
  if (!app.isPackaged) return;
  const on = kiosk.enabled();
  app.setLoginItemSettings({ openAtLogin: on });
  if (win) win.setKiosk(on);
  if (!on) return;
  fs.rmSync(exitFlag(), { force: true });
  startHelper('watchdog.ps1', ['-Exe', process.execPath]);
  startHelper('keyguard.ps1');
}

function quit() {
  quitting = true;
  fs.writeFileSync(exitFlag(), '');
  app.quit();
}

function showPanel() {
  if (panel) return panel.focus();
  panel = new BrowserWindow({
    parent: win,
    modal: true,
    width: 420,
    height: 480,
    resizable: false,
    autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'kiosk-preload.cjs') },
  });
  panel.removeMenu();
  panel.on('closed', () => (panel = null));
  panel.loadFile(path.join(__dirname, 'kiosk.html'));
}

const requestExit = () => (kiosk.enabled() ? showPanel() : quit());

const fromPanel = (event) => panel && event.sender === panel.webContents;
ipcMain.handle('kiosk:state', (event) =>
  fromPanel(event) ? { enabled: kiosk.enabled(), hasPasscode: kiosk.hasPasscode() } : null
);
ipcMain.handle('kiosk:act', (event, action, passcode) => {
  if (!fromPanel(event)) return 'Not allowed.';
  const refused = 'Wrong passcode. After 5 tries, wait 30 seconds.';
  try {
    if (action === 'on') kiosk.enable(passcode);
    else if (action === 'off') {
      if (!kiosk.disable(passcode)) return refused;
    } else if (action === 'exit') {
      if (!kiosk.check(passcode)) return refused;
      quit();
      return '';
    } else return 'Not allowed.';
  } catch (err) {
    return err.message;
  }
  applyKiosk();
  panel.close();
  return '';
});

function createWindow() {
  win = new BrowserWindow({
    fullscreen: true,
    autoHideMenuBar: true,
    backgroundColor: '#0c0602',
    icon: path.join(__dirname, 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      backgroundThrottling: false,
    },
  });
  win.removeMenu();

  win.webContents.on('before-input-event', (event, input) => {
    if (input.type !== 'keyDown') return;
    const key = input.key.toLowerCase();
    if (key === 'f11' && !kiosk.enabled()) win.setFullScreen(!win.isFullScreen());
    else if (key === 'f5') win.reload();
    else if (input.control && input.shift && key === 'q') requestExit();
    else if (input.control && input.shift && key === 'k') showPanel();
    else return;
    event.preventDefault();
  });

  // The game stays in this window; other links open in the normal browser.
  const openOutside = (url) => {
    if (url.startsWith('https://')) shell.openExternal(url);
  };
  win.webContents.on('will-navigate', (event, url) => {
    if (url.startsWith(`${ORIGIN}/`)) return;
    event.preventDefault();
    openOutside(url);
  });
  win.webContents.setWindowOpenHandler(({ url }) => {
    openOutside(url);
    return { action: 'deny' };
  });

  win.webContents.on('render-process-gone', () => win.reload());
  win.on('close', (event) => {
    if (quitting || !kiosk.enabled()) return;
    event.preventDefault();
    showPanel();
  });
  win.on('closed', () => (win = null));
  win.loadURL(ORIGIN);
}

ipcMain.on('app:exit', () => requestExit());
// Let Windows shut down or sign out without asking for the passcode.
app.on('before-quit', () => (quitting = true));

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (!win) return;
    if (win.isMinimized()) win.restore();
    win.focus();
  });

  app.whenReady().then(async () => {
    const allowed = (permission, url) => permission === 'media' && String(url).startsWith(ORIGIN);
    session.defaultSession.setPermissionRequestHandler((contents, permission, callback) =>
      callback(allowed(permission, contents.getURL()))
    );
    session.defaultSession.setPermissionCheckHandler((_contents, permission, origin) => allowed(permission, origin));

    try {
      await startServer({ root: path.join(__dirname, '..', 'dist'), apiOrigin: API_ORIGIN, port: PORT });
    } catch (err) {
      dialog.showErrorBox('DiwaliPlay cannot start', err.message);
      app.quit();
      return;
    }
    kiosk = createKiosk(app.getPath('userData'));
    createWindow();
    applyKiosk();
    keepAwake(API_ORIGIN);
  });

  app.on('window-all-closed', () => app.quit());
}
