const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('kiosk', {
  state: () => ipcRenderer.invoke('kiosk:state'),
  act: (action, passcode) => ipcRenderer.invoke('kiosk:act', action, passcode),
});
