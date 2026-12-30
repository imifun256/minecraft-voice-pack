// テイク（録音したogg）のファイル保存。Electronメインプロセスから使う。
const fs = require("node:fs");
const path = require("node:path");

function createStore(baseDir) {
  const dir = path.join(baseDir, "takes");
  const indexPath = path.join(dir, "index.json");

  function ensureDir() {
    fs.mkdirSync(dir, { recursive: true });
  }
  function readIndex() {
    try {
      const rows = JSON.parse(fs.readFileSync(indexPath, "utf8"));
      return Array.isArray(rows) ? rows : [];
    } catch (e) {
      return [];
    }
  }
  function writeIndex(rows) {
    ensureDir();
    const tmp = indexPath + ".tmp";
    fs.writeFileSync(tmp, JSON.stringify(rows, null, 2));
    fs.renameSync(tmp, indexPath);
  }
  function safeId(id) {
    if (!/^[A-Za-z0-9_-]+$/.test(String(id))) throw new Error("invalid take id");
    return String(id);
  }

  return {
    dir,
    list() {
      const rows = readIndex().sort((a, b) => a.createdAt - b.createdAt);
      const out = [];
      for (const r of rows) {
        const file = path.join(dir, safeId(r.id) + ".ogg");
        if (!fs.existsSync(file)) continue;
        out.push({ ...r, data: fs.readFileSync(file) });
      }
      return out;
    },
    save(meta, data) {
      ensureDir();
      const id = safeId(meta.id);
      fs.writeFileSync(path.join(dir, id + ".ogg"), Buffer.from(data));
      const rows = readIndex().filter((r) => r.id !== id);
      rows.push({
        id,
        event: String(meta.event),
        dur: Number(meta.dur) || 0,
        createdAt: Number(meta.createdAt) || Date.now(),
      });
      writeIndex(rows);
      return { ok: true };
    },
    remove(id) {
      const sid = safeId(id);
      try { fs.unlinkSync(path.join(dir, sid + ".ogg")); } catch (e) {}
      writeIndex(readIndex().filter((r) => r.id !== sid));
      return { ok: true };
    },
    clear() {
      for (const r of readIndex()) {
        try { fs.unlinkSync(path.join(dir, safeId(r.id) + ".ogg")); } catch (e) {}
      }
      writeIndex([]);
      return { ok: true };
    },
  };
}

module.exports = { createStore };
