const { app, BrowserWindow, session, dialog, shell } = require("electron");
const path = require("node:path");

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  let win = null;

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

    // zip書き出しは保存ダイアログを出す
    session.defaultSession.on("will-download", (event, item) => {
      const defaultPath = path.join(app.getPath("downloads"), item.getFilename());
      const savePath = dialog.showSaveDialogSync(win, {
        title: "リソースパックを保存",
        defaultPath,
        filters: [{ name: "リソースパック (zip)", extensions: ["zip"] }],
      });
      if (savePath) item.setSavePath(savePath);
      else item.cancel();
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

  app.whenReady().then(createWindow);
  app.on("window-all-closed", () => app.quit());
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
}
