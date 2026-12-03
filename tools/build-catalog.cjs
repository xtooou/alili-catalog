#!/usr/bin/env node
/**
 * build-catalog.cjs — 把本地总仓 editor-assets 整理成规整的线上素材仓库
 *
 * 一条命令完成：
 *   1. 扫描 editor-assets/manifest.json 中 enabled 的素材
 *   2. 按 catalog/<类型>/<slug>/ 规范复制到本仓库（每个素材一个目录）
 *   3. 计算 sha256 / bytes，生成 catalog/<类型>/index.json
 *   4. 合并 v1 的 11 条 seed（保留原 id 与路径，兼容已保存的工程）
 *   5. 生成 manifest.json / README.md / LICENSES.md
 *
 * 新增素材：往 catalog/<类型>/<新目录>/ 丢文件，再跑一次本脚本即可。
 * 脚本只认目录不认数据库，不会覆盖用户手工加的目录。
 *
 * 用法：node tools/build-catalog.cjs
 */
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const SRC = 'C:/Users/Administrator/Desktop/我的软件/editor-assets';
const OUT = path.resolve(__dirname, '..');
const CATALOG = path.join(OUT, 'catalog');
const SEED = path.join(__dirname, 'seed-v1.json');
const BASE = 'https://cdn.jsdelivr.net/gh/xtooou/alili-catalog@main/';
const VERSION = '2.0.0';

// 源类型 → 目标规范目录 / 客户端消费类型 / 主文件统一名 / 引擎
// 客户端 CATALOG_PAGE_TYPE 只认 5 个主类型；sourceType 保留原始细分，便于以后扩展页面。
const MAP = {
  'transition':        { dir: 'transition',  type: 'transition', engine: 'shader-map', file: 'shader.wgsl' },
  'color-lut':         { dir: 'filter',      type: 'filter',     engine: 'lut',        file: 'filter.cube' },
  'effect-shader':     { dir: 'filter',      type: 'effect-shader', engine: 'params',    file: 'shader.wgsl' },
  'font':              { dir: 'font',        type: 'font',       engine: 'font',       file: 'font.woff2' },
  'audio-sfx':         { dir: 'audio',       type: 'audio',      engine: 'audio',      file: 'sound' },
  'sticker-static':    { dir: 'sticker',     type: 'sticker',    engine: 'image',      file: 'sticker' },
  'sticker-animated':  { dir: 'sticker',     type: 'sticker',    engine: 'image',      file: 'sticker' },
  'fancy-style':       { dir: 'text-style',  type: 'text-style', engine: 'text-preset',file: 'preset.json' },
  'karaoke-preset':    { dir: 'karaoke',     type: 'karaoke',    engine: 'karaoke',    file: 'preset.json' },
};

// 36 个 WGSL 转场显式映射到渲染层已实现的 6 种引擎，保证点一下就真生效。
// 渲染层不会编译 WGSL（PixiJS WebGL），映射是唯一不引入第二套渲染语义的做法。
const TRANS_ENGINE = (id, name, category) => {
  const s = (id + ' ' + name + ' ' + (category || '')).toLowerCase();
  if (/dissolve|crossfade|fade|淡|溶/.test(s)) return 'dissolve';
  if (/wipe|擦除|band|reveal|slide.*(out|in)/.test(s)) return 'wipe';
  if (/zoom|缩放|scale|grow|shrink/.test(s)) return 'zoom';
  if (/spin|rotat|旋转|swirl|twirl/.test(s)) return 'spin';
  if (/push|slide|推|滑动|move|swap/.test(s)) return 'push';
  if (/fade|black|白|黑/.test(s)) return 'fade';
  return 'dissolve';
};

const sha256 = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const sizeOf = (p) => fs.statSync(p).size;
const safe = (s) => String(s).replace(/[^a-zA-Z0-9._-]/g, '-').replace(/^-+/, '') || 'item';
const human = (n) => n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : (n / 1024).toFixed(1) + ' KB';
const title = (s) => String(s).replace(/[-_]+/g, ' ').replace(/\b\w/g, c => c.toUpperCase()).trim();

function main() {
  const src = JSON.parse(fs.readFileSync(path.join(SRC, 'manifest.json'), 'utf8'));
  const seed = fs.existsSync(SEED) ? JSON.parse(fs.readFileSync(SEED, 'utf8')) : { items: [] };
  const seedIds = new Set(seed.items.map(i => i.id));
  const seedAssets = new Set(seed.items.map(i => i.asset).filter(Boolean));

  // 重要：绝不整体删除 catalog/ —— 用户手工新增的目录必须原样保留。
  // 源仓库生成的条目只覆盖自己的主文件；源仓库里已删掉的条目留在本目录但不进 manifest。
  fs.mkdirSync(CATALOG, { recursive: true });
  const generatedAssets = new Set();

  const items = [];
  const byDir = {};
  const skipped = [];
  let copied = 0, totalBytes = 0;

  for (const raw of src.items) {
    if (!raw.enabled) continue;
    const m = MAP[raw.type];
    if (!m) { skipped.push(`${raw.type}:${raw.id} 未知类型`); continue; }

    const srcFile = path.join(SRC, raw.path);
    if (!fs.existsSync(srcFile)) { skipped.push(`${raw.type}:${raw.id} 源文件缺失`); continue; }

    // 贴纸：lottie.json 不是可直接显示的图，优先挑可视文件；动画 JSON 作为附加资产保留。
    let chosen = srcFile, ext = path.extname(srcFile).toLowerCase();
    let extra = null;
    if (raw.type.startsWith('sticker-')) {
      const dir = path.dirname(srcFile);
      const files = (raw.files || []).filter(f => fs.existsSync(path.join(dir, f)));
      const pick = ['thumb.png', 'icon.svg', 'vector.svg', 'preview.webp', 'thumb.webp', 'preview.png']
        .find(n => files.includes(n));
      if (pick) { chosen = path.join(dir, pick); ext = path.extname(pick).toLowerCase(); }
      if (raw.type === 'sticker-animated' && files.includes('lottie.json')) {
        extra = path.join(dir, 'lottie.json');
      }
    }

    const slug = safe(raw.id);
    const id = m.type + '.' + slug;
    if (seedIds.has(id) || seedAssets.has(`catalog/${m.dir}/${slug}/${m.file}${ext}`)) {
      skipped.push(`${raw.type}:${raw.id} 与 v1 seed 重复，保留 seed`);
      continue;
    }

    const relDir = `catalog/${m.dir}/${slug}`;
    const outDir = path.join(OUT, relDir);
    fs.mkdirSync(outDir, { recursive: true });

    // 主文件统一命名，扩展名保留；音频/贴纸按实际后缀
    const mainName = (m.file.includes('.') ? m.file : m.file + ext);
    const asset = `${relDir}/${mainName}`;
    generatedAssets.add(asset);
    fs.copyFileSync(chosen, path.join(outDir, mainName));
    copied++; totalBytes += sizeOf(chosen);

    let extraAsset = null;
    if (extra) {
      extraAsset = `${relDir}/animation.json`;
      fs.copyFileSync(extra, path.join(outDir, 'animation.json'));
      copied++; totalBytes += sizeOf(extra);
    }

    const item = {
      id,
      type: m.type,
      sourceType: raw.type,
      engine: raw.type === 'transition' ? TRANS_ENGINE(raw.id, raw.name, raw.category)
        : raw.type === 'fancy-style' ? 'text-preset'
        : raw.type === 'karaoke-preset' ? 'karaoke'
        : m.engine,
      name: raw.nameZh || title(raw.name || raw.id),
      nameEn: raw.name || null,
      category: raw.categoryZh || raw.category || null,
      thumb: (m.dir === 'sticker' || m.dir === 'text-style' || m.dir === 'karaoke') ? asset : null,
      asset,
      bytes: sizeOf(chosen),
      sha256: sha256(chosen),
      license: raw.license || 'see LICENSES.md',
      source: raw.source || null,
      tags: raw.tags || [],
    };
    if (extraAsset) item.animation = extraAsset;
    if (raw.type === 'transition') item.defaultDuration = 0.6;
    if (raw.type === 'color-lut') { item.engine = 'lut'; item.lutSize = 13; item.intensity = 1; }
    if (raw.type === 'font') item.family = raw.name || item.family || slug;
    if (raw.type === 'audio-sfx') item.engine = 'audio';

    items.push(item);
    (byDir[m.dir] ||= []).push(item);
  }

  // 合并用户手工新增的目录：只要按规范丢文件进来，跑一次脚本就自动入 manifest。
  const DIR_TYPE = {
    transition: 'transition', filter: 'filter', font: 'font', audio: 'audio',
    sticker: 'sticker', 'text-style': 'text-style', karaoke: 'karaoke',
  };
  const DIR_ENGINE = {
    transition: 'dissolve', filter: 'lut', font: 'font', audio: 'audio',
    sticker: 'image', 'text-style': 'text-preset', karaoke: 'karaoke',
  };
  const SKIP_FILES = new Set(['meta.json', 'index.json', 'animation.json']);
  const knownIds = new Set(items.map(i => i.id));

  for (const dir of Object.keys(DIR_TYPE)) {
    const typeDir = path.join(CATALOG, dir);
    if (!fs.existsSync(typeDir)) continue;
    for (const ent of fs.readdirSync(typeDir, { withFileTypes: true })) {
      if (!ent.isDirectory()) continue;
      const slug = ent.name;
      const d = path.join(typeDir, slug);
      const files = fs.readdirSync(d).filter(f => !SKIP_FILES.has(f) && fs.statSync(path.join(d, f)).isFile());
      if (!files.length) continue;
      const mainName = files.find(f => /^(filter\.cube|shader\.wgsl|font\.woff2|preset\.json|sticker\.|sound\.)/.test(f)) || files[0];
      const asset = `catalog/${dir}/${slug}/${mainName}`;
      if (generatedAssets.has(asset)) continue;          // 本次由源仓库生成，已处理
      const id = DIR_TYPE[dir] + '.' + safe(slug);
      if (seedIds.has(id) || knownIds.has(id)) { skipped.push(`${id} 与已有条目重名`); continue; }
      knownIds.add(id);

      let meta = {};
      try { meta = JSON.parse(fs.readFileSync(path.join(d, 'meta.json'), 'utf8')); } catch (_) {}
      const mainPath = path.join(d, mainName);
      const item = {
        id, type: meta.type || DIR_TYPE[dir], sourceType: dir, engine: meta.engine || DIR_ENGINE[dir],
        name: meta.name || title(slug), nameEn: meta.nameEn || null,
        category: meta.category || null,
        thumb: (dir === 'sticker' || dir === 'text-style' || dir === 'karaoke') ? asset : (meta.thumb || null),
        asset, bytes: sizeOf(mainPath), sha256: sha256(mainPath),
        license: meta.license || 'see LICENSES.md', source: meta.source || '手工新增',
        tags: meta.tags || [], manual: true,
      };
      if (fs.existsSync(path.join(d, 'animation.json'))) item.animation = `catalog/${dir}/${slug}/animation.json`;
      if (dir === 'transition') item.defaultDuration = meta.defaultDuration || 0.6;
      if (dir === 'filter' && /\.cube$/.test(mainName)) { item.engine = 'lut'; item.lutSize = 13; item.intensity = 1; }
      if (dir === 'font') item.family = meta.family || item.name;
      items.push(item);
      (byDir[dir] ||= []).push(item);
    }
  }

  // 每个类型一份索引，方便人肉浏览与后续批量新增
  for (const [dir, list] of Object.entries(byDir)) {
    fs.writeFileSync(path.join(CATALOG, dir, 'index.json'),
      JSON.stringify({ type: dir, count: list.length, items: list.map(i => ({
        id: i.id, name: i.name, asset: i.asset, sha256: i.sha256, license: i.license,
      })) }, null, 2) + '\n');
  }

  // v1 seed 原样合并（id / asset / sha256 都不变，已保存的工程不会失效）
  const all = [...seed.items.map(i => ({ ...i, legacy: true })), ...items];
  const counts = {};
  for (const i of all) counts[i.type] = (counts[i.type] || 0) + 1;

  const manifest = {
    schemaVersion: 1,
    name: 'alili-catalog',
    version: VERSION,
    base: BASE,
    updatedAt: new Date().toISOString(),
    generatedBy: 'tools/build-catalog.cjs',
    source: { repo: 'editor-assets', enabled: src.totals.enabled, copied: items.length },
    counts,
    items: all,
  };
  fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
  fs.writeFileSync(path.join(OUT, 'LICENSES.md'), licenses(all));
  fs.writeFileSync(path.join(OUT, 'README.md'), readme(manifest, byDir, skipped));

  console.log(`OK 整理 ${copied} 个文件 / ${human(totalBytes)}`);
  console.log(`OK manifest ${all.length} 条 (seed ${seed.items.length} + 新 ${items.length})`);
  console.log('OK counts ' + JSON.stringify(counts));
  if (skipped.length) console.log(`跳过 ${skipped.length} 条：` + skipped.slice(0, 8).join('; '));
}

function licenses(all) {
  const groups = {};
  for (const i of all) {
    const k = String(i.license || '未标注');
    (groups[k] ||= []).push(i);
  }
  let s = '# 素材许可清单\n\n本文件由 `tools/build-catalog.cjs` 自动生成，请勿手工编辑。\n';
  s += '每个素材的 `source`、`license` 也写在 `manifest.json` 对应条目里。\n\n';
  for (const [lic, list] of Object.entries(groups).sort((a, b) => b[1].length - a[1].length)) {
    s += `## ${lic} — ${list.length} 条\n\n`;
    const sources = [...new Set(list.map(i => i.source).filter(Boolean))].slice(0, 12);
    if (sources.length) s += sources.map(x => `- ${x}`).join('\n') + '\n\n';
  }
  return s;
}

function readme(m, byDir, skipped) {
  const rows = Object.entries(byDir).sort().map(([d, l]) =>
    `| \`catalog/${d}/\` | ${l.length} | ${[...new Set(l.map(i => i.sourceType))].join(', ')} |`).join('\n');
  return `# alili-catalog

在线素材仓库。客户端启动时拉 \`manifest.json\`，点用才下载本体，本地缓存后走 \`media://\`。

CDN 根：\`${BASE}\`

## 目录规范

| 目录 | 条目数 | 源类型 |
|---|---:|---|
${rows}

每个素材一个目录：\`catalog/<类型>/<slug>/\`，里面是主文件（统一命名）+ 可选的 \`animation.json\`。
每个类型下有一份 \`index.json\`，列出该类型全部条目与 sha256，方便人肉核对。
\`asset/\` 与 \`thumb/\` 是 v1 的 11 条样本及其缩略图，**保留不动**以兼容已保存的工程。

## 新增素材（3 步）

1. 在对应类型下建目录并丢文件，例如 \`catalog/filter/my-new-lut/filter.cube\`。
   - 目录名即素材 id 的 slug；主文件名用该类型的约定名（见下表）。
   - 可选：在同目录放 \`meta.json\`，写 \`{"name":"显示名","category":"分类","license":"MIT","source":"来源"}\`。
   - 不放 \`meta.json\` 也行，脚本会按目录名自动生成显示名。
2. 在仓库根目录跑 \`node tools/build-catalog.cjs\`。
   - 脚本会扫描 \`catalog/\` 里**所有**目录（含手工新增的），重算 sha256 / bytes，重建 \`manifest.json\`、各类型 \`index.json\`、\`LICENSES.md\`。
   - 已有条目保持 id 与路径不变，不会重复上传。
3. \`git add -A && git commit -m "新增 XX 素材" && git push\`。
   - 大批量可用 \`node tools/push-batches.cjs\`，按类型分批提交推送，断了能接着跑。

主文件约定名：

| 类型 | 主文件名 |
|---|---|
| transition | \`shader.wgsl\` |
| filter (LUT) | \`filter.cube\` |
| filter (特效) | \`shader.wgsl\` |
| font | \`font.woff2\` |
| audio | \`sound.wav\` / \`sound.mp3\` / 其它音频后缀 |
| sticker | \`sticker.svg\` / \`sticker.png\` / \`sticker.webp\` |
| text-style / karaoke | \`preset.json\` |

## manifest 字段

\`id\` \`type\` \`sourceType\` \`engine\` \`name\` \`nameEn\` \`category\` \`thumb\` \`asset\` \`bytes\` \`sha256\` \`license\` \`source\` \`tags\`。
客户端按 \`type\` 分页，下载时按 \`asset\` 取文件并用 \`sha256\` 校验。

- \`transition\` 的 \`engine\` 是渲染层已实现的 6 种引擎之一（dissolve / fade / wipe / zoom / push / spin），
  源 WGSL 作为资产保留，客户端不编译 WGSL —— 预览与导出始终共用同一套 \`render(project,t)\`。
- \`filter\` 的 \`engine=lut\` 走 GPU 3D LUT；\`engine=params\` 走真实调色参数。
- \`text-style\` / \`karaoke\` 的 \`engine\` 是 \`text-preset\` / \`karaoke\`，命中文字预设与逐字动画。

## 当前状态

- 版本 \`${m.version}\`，共 **${m.items.length}** 条，更新于 ${m.updatedAt}。
- 源仓库 \`editor-assets\` 启用 ${m.source.enabled} 条，本次整理入库 ${m.source.copied} 条${skipped.length ? `，跳过 ${skipped.length} 条（与 v1 seed 重复或源文件缺失）` : ''}。
`;
}

main();
