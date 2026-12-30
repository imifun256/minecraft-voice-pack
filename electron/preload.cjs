const { contextBridge, ipcRenderer } = require("electron");

// レンダラーには保存まわりの最小限のAPIだけ渡す
contextBridge.exposeInMainWorld("voicePackNative", {
  listTakes: () => ipcRenderer.invoke("takes:list"),
  saveTake: (meta, data) => ipcRenderer.invoke("takes:save", meta, data),
  deleteTake: (id) => ipcRenderer.invoke("takes:delete", id),
  clearTakes: () => ipcRenderer.invoke("takes:clear"),
  savePack: (filename, data) => ipcRenderer.invoke("pack:save", filename, data),
});
