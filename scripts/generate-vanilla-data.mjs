// バニラ sounds.json から、モブの声カタログ追加分と
// 「イベント -> 代表サウンドファイル名」対応表を生成する。
// 使い方: node scripts/generate-vanilla-data.mjs [sounds.jsonのパス]
//   パス省略時は misode/mcmeta の 26.4.1 ブランチから取得する。
// 出力: src/generated/mob-catalog.json, src/generated/vanilla-sound-map.json
// 音源ファイル自体は同梱しない（元の音再生は実行時にMojang CDNから取得）。
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const VERSION = "26.4.1";
const SOUNDS_URL = `https://raw.githubusercontent.com/misode/mcmeta/${VERSION}-assets-json/assets/minecraft/sounds.json`;

let vanilla;
if (process.argv[2]) {
  vanilla = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
} else {
  const res = await fetch(SOUNDS_URL);
  if (!res.ok) throw new Error(`sounds.json取得失敗: HTTP ${res.status}`);
  vanilla = await res.json();
}

// 既存の手書きカタログにあるイベントは重複追加しない
const appHtml = fs.readFileSync(path.join(root, "src", "app.html"), "utf8");
const existing = new Set([...appHtml.matchAll(/\["([a-z0-9_.-]+)","/g)].map(m => m[1]));

/* モブ名（日本語） */
const MOB_NAME = {
  allay:"アレイ", armadillo:"アルマジロ", axolotl:"ウーパールーパー", baby_cat:"子ネコ",
  baby_chicken:"ひよこ", baby_horse:"子ウマ", baby_nautilus:"子オウムガイ", baby_pig:"子ブタ",
  baby_wolf:"子オオカミ", bat:"コウモリ", bee:"ミツバチ", blaze:"ブレイズ", bogged:"ボグド",
  breeze:"ブリーズ", camel:"ラクダ", camel_husk:"ラクダハスク", cat:"ネコ", cat_royal:"ロイヤルキャット",
  chicken:"ニワトリ", chicken_picky:"ピッキーチキン", cod:"タラ", copper_golem:"銅ゴーレム",
  copper_golem_become_statue:"銅ゴーレム（像化）", copper_golem_oxidized:"銅ゴーレム（酸化）",
  copper_golem_weathered:"銅ゴーレム（風化）", cow:"ウシ", cow_moody:"ムーディーカウ",
  creaking:"クリーキング", creeper:"クリーパー", cushion:"クッション", dolphin:"イルカ",
  donkey:"ロバ", drowned:"ドラウンド", elder_guardian:"エルダーガーディアン",
  ender_dragon:"エンダードラゴン", enderman:"エンダーマン", endermite:"エンダーマイト",
  evoker:"エヴォーカー", fox:"キツネ", frog:"カエル", frostbite:"フロストバイト",
  ghast:"ガスト", ghastling:"ガストリング", glow_squid:"ヒカリイカ", goat:"ヤギ",
  guardian:"ガーディアン", happy_ghast:"ハッピーガスト", hoglin:"ホグリン", horse:"ウマ",
  husk:"ハスク", illusioner:"イリュージョナー", iron_golem:"アイアンゴーレム", llama:"ラマ",
  magma_cube:"マグマキューブ", mooshroom:"ムーシュルーム", mule:"ラバ", nautilus:"オウムガイ",
  ocelot:"ヤマネコ", panda:"パンダ", parched:"パーチド", parrot:"オウム", phantom:"ファントム",
  pig:"ブタ", pig_big:"ビッグピッグ", pig_mini:"ミニピッグ", piglin:"ピグリン",
  piglin_brute:"ピグリンブルート", pillager:"ピリジャー", player:"プレイヤー",
  polar_bear:"シロクマ", puffer_fish:"フグ", rabbit:"ウサギ", ravager:"ラヴェジャー",
  salmon:"サケ", sheep:"ヒツジ", shulker:"シュルカー", silverfish:"シルバーフィッシュ",
  skeleton:"スケルトン", skeleton_horse:"スケルトンホース", slime:"スライム",
  small_sulfur_cube:"小さい硫黄キューブ", sniffer:"スニッファー", snow_golem:"スノウゴーレム",
  spider:"クモ", squid:"イカ", stray:"ストレイ", strider:"ストライダー",
  sulfur_cube:"硫黄キューブ", tadpole:"オタマジャクシ", tropical_fish:"熱帯魚", turtle:"カメ",
  vex:"ヴェックス", villager:"村人", vindicator:"ヴィンディケーター",
  wandering_trader:"行商人", warden:"ウォーデン", witch:"ウィッチ", wither:"ウィザー",
  wither_skeleton:"ウィザースケルトン", wolf:"オオカミ", wolf_angry:"オオカミ（怒り）",
  wolf_big:"オオカミ（大）", wolf_cute:"オオカミ（かわいい）", wolf_grumpy:"オオカミ（不機嫌）",
  wolf_puglin:"オオカミ（パグリン）", wolf_sad:"オオカミ（悲しい）", zoglin:"ゾグリン",
  zombie:"ゾンビ", zombie_horse:"ゾンビホース", zombie_nautilus:"ゾンビオウムガイ",
  zombie_villager:"村人ゾンビ", zombified_piglin:"ゾンビピグリン",
};
/* 敵モブ判定（それ以外は動物・村人） */
const HOSTILE = new Set(("blaze bogged breeze creeper drowned elder_guardian ender_dragon enderman " +
  "endermite evoker frostbite ghast guardian hoglin husk illusioner magma_cube parched phantom " +
  "piglin piglin_brute pillager ravager shulker silverfish skeleton slime small_sulfur_cube spider " +
  "stray sulfur_cube vex vindicator warden witch wither wither_skeleton zoglin zombie " +
  "zombie_nautilus zombie_villager zombified_piglin camel_husk creaking").split(" "));

/* 動作名（日本語）。ここにある動作だけを「声らしい」として採用する。
   step/swim/flop/saddle/chest/armor/gallop/land/jump等の移動・装備ノイズは除外。
   ただし面白いもの（squish, roll, peek, shake, milk, shear, bounce等）は残す。 */
const ACTION_NAME = {
  ambient:"の鳴き声", ambient_land:"の鳴き声（陸）", ambient_water:"の鳴き声（水中）",
  ambient_baby:"の赤ちゃんの鳴き声", aggressive_ambient:"の攻撃的な鳴き声",
  worried_ambient:"の心配そうな鳴き声", stray_ambient:"の鳴き声（はぐれ）",
  ambient_with_item:"の鳴き声（アイテム持ち）", ambient_without_item:"の鳴き声（手ぶら）",
  loop:"の羽音", loop_aggressive:"の攻撃的な羽音",
  hurt:"がダメージを受けた", hurt_land:"がダメージを受けた（陸）",
  hurt_water:"がダメージを受けた（水中）", hurt_baby:"の赤ちゃんがダメージを受けた",
  hurt_small:"（小）がダメージを受けた", hurt_closed:"がダメージを受けた（閉じ）",
  hurt_reduced:"がダメージを受けた（軽減）", hurt_drown:"が溺れてダメージを受けた",
  hurt_freeze:"が凍えてダメージを受けた", hurt_on_fire:"が燃えてダメージを受けた",
  hurt_sweet_berry_bush:"がベリーでダメージを受けた",
  death:"が死んだ", death_land:"が死んだ（陸）", death_water:"が死んだ（水中）",
  death_baby:"の赤ちゃんが死んだ", death_small:"（小）が死んだ",
  attack:"の攻撃", celebrate:"の歓声", angry:"が怒った", growl:"がうなる",
  scream:"の叫び", screech:"の叫び", roar:"の咆哮", purr:"のゴロゴロ", purreow:"の甘えた鳴き声",
  hiss:"の威嚇", eat:"が食べる", drink:"が飲む", drink_milk:"がミルクを飲む",
  drink_potion:"がポーションを飲む", sneeze:"のくしゃみ", pre_sneeze:"のくしゃみの予兆",
  sniff:"が匂いをかぐ", sniffing:"が匂いをかぐ", scenting:"が匂いをたどる",
  searching:"が探している", whine:"の寂しそうな声", pant:"の息づかい",
  beg_for_food:"がおねだりする", trade:"と取引した", yes:"がうなずく", no:"が首を振る",
  cast_spell:"の詠唱", shoot:"が撃つ", throw:"が投げる", spit:"が唾を吐く",
  sting:"が刺す", bite:"が噛みつく", tongue:"が舌を伸ばす", lay_egg:"が卵を産む",
  egg:"が卵を産む", milk:"からミルクを絞る", shear:"の毛を刈る",
  squish:"が跳ねる", bounce:"が弾む", happy:"が嬉しそう", play:"が遊ぶ",
  aggro:"が怒った", retreat:"が逃げる", charge:"の突進", wind_burst:"の風圧",
  inhale:"が息を吸う", teleport:"がテレポート", spawn:"が出現",
  convert:"が変化した", converted:"が元に戻った", converted_to_zombie:"がゾンビ化した",
  converted_to_zombified:"がゾンビ化した", converted_to_drowned:"がドラウンド化した",
  converted_to_stray:"がストレイ化した", converted_to_frostbite:"がフロストバイト化した",
  cure:"が治療された", infect:"が感染させた", sonic_boom:"のソニックブーム",
  sonic_charge:"のソニックチャージ", heartbeat:"の心音", listening:"が聞き耳を立てる",
  listening_angry:"が怒って聞き耳を立てる", agitated:"が興奮した", warning:"の警告",
  warn:"の警告", stare:"が見つめる", curse:"の呪い", admiring_item:"がアイテムに見とれる",
  jealous:"が嫉妬する", item_given:"にアイテムを渡した", item_taken:"からアイテムを受け取る",
  item_thrown:"がアイテムを投げる", item_drop:"がアイテムを落とす",
  item_no_drop:"がアイテムを落とさない", no_item_get:"がアイテムを拾えない",
  no_item_no_get:"がアイテムを拾えない", cant_breed:"が繁殖できない",
  suspicious_milk:"から怪しいミルクを絞る", freeze:"が固まる", unfreeze:"が動き出す",
  sway:"が揺れる", twitch:"がピクッとする", activate:"が目覚める", deactivate:"が眠る",
  peek:"が覗く", roll:"が丸まる", unroll_start:"が丸まりを解き始める",
  unroll_finish:"が丸まりを解いた", dig:"が掘る", emerge:"が出現", digging:"が掘る",
  digging_stop:"が掘るのをやめる", shake:"が体を震わせる", break_block:"がブロックを壊す",
  attack_iron_door:"が鉄ドアを叩く", attack_wooden_door:"が木ドアを叩く",
  break_wooden_door:"が木ドアを壊す", repair:"を修理する", damage:"がダメージを受けた",
  blow_out:"が膨らむ", blow_up:"が膨らむ", grow_up:"が成長した", egg_hatch:"の卵が孵る",
  breath:"の息づかい", breathe:"の息づかい", swag:"の装飾音", dash:"のダッシュ",
  dash_ready:"のダッシュ準備", prepare_attack:"の攻撃準備", prepare_summon:"の召喚準備",
  prepare_wololo:"のウォロロ詠唱", prepare_blindness:"の盲目詠唱",
  prepare_mirror:"の鏡詠唱", prepare_ram:"の突進準備", ram_impact:"の突進ヒット",
  sleep:"が眠る", agitated_ambient:"の興奮した鳴き声", idle_air:"の鳴き声（空中）",
  idle_water:"の鳴き声（水中）", idle_ground:"の鳴き声（地上）", idle:"の鳴き声",
  drop_seed:"が種を落とす", brush:"をブラッシングする", scute_drop:"がウロコを落とす",
  shamble:"がよちよち歩く", shamble_baby:"の赤ちゃんがよちよち歩く",
  burp:"のゲップ", levelup:"のレベルアップ",
  "attack.nodamage":"の攻撃（ノーダメージ）",
  "screaming.ambient":"（叫ぶ）の鳴き声", "screaming.death":"（叫ぶ）が死んだ",
  "screaming.eat":"（叫ぶ）が食べる", "screaming.hurt":"（叫ぶ）がダメージを受けた",
  "screaming.milk":"（叫ぶ）からミルクを絞る", "screaming.prepare_ram":"（叫ぶ）の突進準備",
  "screaming.ram_impact":"（叫ぶ）の突進ヒット",
  work_armorer:"（防具鍛冶）の作業音", work_butcher:"（肉屋）の作業音",
  work_cartographer:"（製図家）の作業音", work_cleric:"（聖職者）の作業音",
  work_farmer:"（農民）の作業音", work_fisherman:"（漁師）の作業音",
  work_fletcher:"（矢師）の作業音", work_leatherworker:"（革細工師）の作業音",
  work_librarian:"（司書）の作業音", work_mason:"（石工）の作業音",
  work_shepherd:"（羊飼い）の作業音", work_toolsmith:"（道具鍛冶）の作業音",
  work_weaponsmith:"（武器鍛冶）の作業音",
};
/* 硫黄キューブの物理音（*.hit / *.push）はそのモブの「声」として採用 */
const CUBE_PHYSICS = /^(bouncy|eject|explosive|fast_flat|fast_sliding|high_resistance|hot|light|regular|slow_bouncy|slow_flat|slow_sliding|sticky)\.(hit|push)$/;

const generated = { "プレイヤー": [], "敵モブ": [], "動物・村人": [] };
let skippedUnknownMob = 0;
for (const ev of Object.keys(vanilla).sort()) {
  if (!ev.startsWith("entity.") || existing.has(ev)) continue;
  const rest = ev.slice(7).split(".");
  const mob = rest[0], action = rest.slice(1).join(".");
  if (!MOB_NAME[mob]) { skippedUnknownMob++; continue; }
  let name = null;
  if (action.startsWith("imitate.")) {
    const target = action.slice(8);
    name = `オウムが${MOB_NAME[target] || target}の真似をする`;
  } else if (CUBE_PHYSICS.test(action)) {
    const [kind, verb] = action.split(".");
    name = `${MOB_NAME[mob]}（${kind}）の${verb === "hit" ? "ヒット音" : "押し音"}`;
  } else if (ACTION_NAME[action]) {
    name = MOB_NAME[mob] + ACTION_NAME[action];
  } else {
    continue;
  }
  const cat = mob === "player" ? "プレイヤー" : HOSTILE.has(mob) ? "敵モブ" : "動物・村人";
  generated[cat].push([ev, name, ""]);
}

/* イベント -> 代表サウンドファイル名（type:event は再帰解決） */
function representative(ev, seen = new Set()) {
  if (seen.has(ev)) return null;
  seen.add(ev);
  const entry = vanilla[ev];
  if (!entry || !entry.sounds || !entry.sounds.length) return null;
  for (const s of entry.sounds) {
    if (typeof s === "string") return s.replace(/^minecraft:/, "");
    if (s.type === "event") {
      const r = representative(s.name.replace(/^minecraft:/, ""), seen);
      if (r) return r;
    } else if (s.name) {
      return s.name.replace(/^minecraft:/, "");
    }
  }
  return null;
}
const soundMap = {};
for (const ev of Object.keys(vanilla)) {
  const r = representative(ev);
  if (r) soundMap[ev] = r;
}

const outDir = path.join(root, "src", "generated");
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, "mob-catalog.json"), JSON.stringify(generated));
fs.writeFileSync(path.join(outDir, "vanilla-sound-map.json"), JSON.stringify(soundMap));
const counts = Object.entries(generated).map(([c, items]) => `${c}:${items.length}`).join(" ");
const total = Object.values(generated).reduce((a, b) => a + b.length, 0);
console.log(`generated ${total} mob voice candidates (${counts}), skipped unknown-mob entity events: ${skippedUnknownMob}`);
console.log(`sound map: ${Object.keys(soundMap).length} / ${Object.keys(vanilla).length} events`);
