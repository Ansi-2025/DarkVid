const { contextBridge } = require("electron");

contextBridge.exposeInMainWorld("feranixDesktop", {
  isElectron: true,
});
