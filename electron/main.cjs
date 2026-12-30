const { app, BrowserWindow, session, dialog, shell, ipcMain } = require("electron");
const path = require("node:path");
const fs = require("node:fs");
const { createStore } = require("./storage.cjs");

// ポータブル版はexeの隣にデータフォルダを作る（テイクや設定が消えないように）
if (process.env.PORTABLE_EXECUTABLE_DIR) {
  const dataDir = path.join(process.env.PORTABLE_EXECUTABLE_DIR, "minecraft-voice-pack-data");
  try {
    fs.mkdirSync(dataDir, { recursive: true });
    app.setPath("userData", dataDir);
  } catch (e) {
    // 書けない場所なら既定のuserData（%APPDATA%）を使う
  }
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  let win = null;
  let store = null;

  function registerIpc() {
    store = createStore(app.getPath("userData"));

    ipcMain.handle("takes:list", () => store.list());
    ipcMain.handle("takes:save", (event, meta, data) => store.save(meta, data));
    ipcMain.handle("takes:delete", (event, id) => store.remove(id));
    ipcMain.handle("takes:clear", () => store.clear());

    ipcMain.handle("pack:save", async (event, filename, data) => {
      const safeName = String(filename || "voice-pack.zip").replace(/[\\/:*?"<>|]/g, "_");
      const result = await dialog.showSaveDialog(win, {
        title: "リソースパックを保存",
        defaultPath: path.join(app.getPath("downloads"), safeName),
        filters: [{ name: "リソースパック (zip)", extensions: ["zip"] }],
      });
      if (result.canceled || !result.filePath) return { saved: false };
      fs.writeFileSync(result.filePath, Buffer.from(data));
      return { saved: true, path: result.filePath };
    });
  }

  function createWindow() {
    win = new BrowserWindow({
      width: 1120,
      height: 860,
      minWidth: 380,
      minHeight: 560,
      title: "ぼくの声パック工房",
      backgroundColor: "#0d1117",
      autoHideMenuBar: true,
      icon: path.join(__dirname, "..", "build", "icon.png"),
      webPreferences: {
        preload: path.join(__dirname, "preload.cjs"),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
      },
    });

    // マイク許可はこのアプリ内だけ許可する
    session.defaultSession.setPermissionRequestHandler((webContents, permission, callback) => {
      callback(permission === "media");
    });
    session.defaultSession.setPermissionCheckHandler((webContents, permission) => {
      return permission === "media";
    });

    // 外部リンクは既定ブラウザで開く
    win.webContents.setWindowOpenHandler(({ url }) => {
      if (/^https?:\/\//.test(url)) shell.openExternal(url);
      return { action: "deny" };
    });
    win.webContents.on("will-navigate", (event, url) => {
      if (!url.startsWith("file://")) {
        event.preventDefault();
        if (/^https?:\/\//.test(url)) shell.openExternal(url);
      }
    });

    win.loadFile(path.join(__dirname, "..", "dist-app", "app.html"));
    win.on("closed", () => { win = null; });
  }

  app.on("second-instance", () => {
    if (win) {
      if (win.isMinimized()) win.restore();
      win.focus();
    }
  });

  app.whenReady().then(() => {
    registerIpc();
    createWindow();
  });
  app.on("window-all-closed", () => app.quit());
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
}
