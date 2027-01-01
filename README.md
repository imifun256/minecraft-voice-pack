# ぼくの声パック工房

Minecraft Java版の音を、自分の声に置き換えるリソースパックを作る録音ツールです。
録音から Ogg Vorbis 変換、リソースパック（zip）の書き出しまで、このアプリの中だけで完結します。録音データが外部に送信されることはありません。
「元の音」ボタンで、もともとの音を聞くこともできます（音源はアプリに同梱せず、再生時に Mojang 公式サーバーから取得します。そのためこの機能だけネット接続が必要です）。

![スクリーンショット](docs/screenshot.png)

## ダウンロード

[Releases](../../releases) からどうぞ。

- `minecraft-voice-pack-x.y.z-portable.exe` … Windows用アプリ（インストール不要、ダブルクリックで起動）
- `minecraft-voice-pack.html` … ブラウザで開く単体HTML版（Chrome / Floorp 推奨）

> exeはコード署名をしていないため、初回起動時に Windows SmartScreen の警告が出る場合があります。「詳細情報」→「実行」で起動できます。

## 使い方

1. アプリを起動し、マイクの許可を求められたら許可する
2. 変えたい音の「録音」を押して声を出し、もう一度押して止める
   - 候補は811種（プレイヤー／ブロック・足音／敵モブ／動物・村人／環境／レコード・BGM。モブの声は26.4.1のバニラ全モブから網羅的に追加）
   - 「元の音」ボタンでもともとの音を聞けます（Mojang公式サーバーから取得、ネット接続が必要）
   - 「メジャーなモブだけ」で定番モブに絞れます（録音済みの音は絞り込み中でも表示されます）
   - 「亜種も一緒にする」（既定ON）で、ブタに録音した声が大きいブタ・小さいブタ・子ブタにも同じ声で入ります（ウシ／ニワトリ／ネコ／オオカミ／ウマ／オウムガイ／銅ゴーレム／硫黄キューブの色違い・子モブも同様。亜種に自前の録音がある場合はそちらが優先）
   - 同じ音に複数テイク録ると、ゲーム内でランダムに再生されます
   - 前後の無音カットと音量そろえ（ノーマライズ）は自動
   - 音声ファイル（wav/mp3/ogg等）の取り込みもできます
3. 「リソースパック（zip）を書き出す」で zip を保存する
4. zip を解凍せずに `.minecraft/resourcepacks` フォルダに入れる
   （GDLauncher の場合は対象インスタンスのフォルダ内の `resourcepacks`）
5. ゲーム内の「設定 → リソースパック」で有効化する

確認したいときはチャットで `/playsound minecraft:entity.player.hurt master @s` のように打つと、その音だけ鳴らせます。

録音したテイクはexeの隣に作られる `minecraft-voice-pack-data` フォルダに保存されるので、閉じても続きから作れます。exeを移動するときはこのフォルダも一緒に移動してください。

## 対応バージョン

書き出すパックは既定で Minecraft **1.20.1 〜 26.4** 対応です。アプリ内の設定で対象バージョンを絞ることもできます。
音はモノラル Ogg Vorbis で書き出されるため、距離や方向で音量が変わる通常のサウンドとして再生されます。10秒を超える音は自動でストリーミング再生に設定されます。

## 開発

```sh
npm install
npm start          # Electronアプリを起動
npm run dist:win   # Windows用ポータブルexeをビルド（dist/ に出力）
npm run build:html # 単体HTML版をビルド（dist-app/app.html）
node scripts/generate-vanilla-data.mjs # バニラsounds.jsonからモブ候補と対応表を再生成
```

Windows版のビルドと Release への公開は GitHub Actions で行います（`v*` タグを push すると自動でビルド＆公開）。

## ライセンス

MIT License（[LICENSE](LICENSE)）

Ogg Vorbis エンコーダーは [OggVorbisEncoder.js](https://github.com/higuma/ogg-vorbis-encoder-js)（libogg / libvorbis、BSD/MIT）を埋め込んで使用しています。詳細は [NOTICE.md](NOTICE.md) を参照してください。

本ツールは Minecraft 公式とは関係のない非公式ツールです。
