// build-catalog.mjs — 从 editor-assets 源仓库生成 alili-catalog 线上素材仓库
// 用法: node tools/build-catalog.mjs
// 原则: 代码不进仓库，只放数据(配置/LUT/字体/音频) + 缩略图 + manifest

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';

const SRC = 'C:/Users/Administrator/Desktop/我的软件/editor-assets';
const OUT = 'C:/Users/Administrator/Desktop/我的软件/alili-catalog';
const FF  = 'C:/Users/Administrator/Desktop/我的软件/动画工具/ffmpeg/ffmpeg.exe';
const TMP = path.join(process.env.TEMP || '.', 'cat-build');

const BASE = 'https://cdn.jsdelivr.net/gh/xtooou/alili-catalog@main/';
const VERSION = '1.0.0';

fs.rmSync(TMP, { recursive: true, force: true });
fs.mkdirSync(TMP, { recursive: true });
for (const d of ['thumb/transition', 'thumb/filter', 'thumb/audio', 'asset/lut', 'asset/audio', 'asset/font']) {
  fs.mkdirSync(path.join(OUT, d), { recursive: true });
}

const sha256 = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const kb = (p) => fs.statSync(p).size;

function ff(args) {
  execFileSync(FF, ['-y', '-loglevel', 'error', ...args], { cwd: TMP, stdio: ['ignore', 'ignore', 'pipe'] });
}

// 两张风格差很大的测试图，用来做转场示意
function baseFrames() {
  ff(['-f', 'lavfi', '-i', 'testsrc2=s=480x270', '-frames:v', '1', 'a.png']);
  ff(['-f', 'lavfi', '-i', 'smptebars=s=480x270', '-frames:v', '1', 'b.png']);
}

const TRANSITIONS = [
  { engine: 'fade',       name: '淡入淡出', category: '叠化', dur: 0.5, expr: 'A*0.5+B*0.5' },
  { engine: 'band-wipe',  name: '带状擦除', category: '擦除', dur: 0.6, expr: 'if(lt(mod(X/32,2),1),A,B)' },
  { engine: 'cross-zoom', name: '交叉缩放', category: '缩放', dur: 0.6, expr: 'if(lt(pow(X-W/2,2)+pow(Y-H/2,2),pow(W/4,2)),B,A)' },
];

const FILTERS = [
  { slug: 'agfa-apx-100',          name: '爱克发 APX 100', nameEn: 'Agfa Apx 100',          category: '黑白' },
  { slug: 'fuji-3510-constlclip',  name: '富士 3510',      nameEn: 'Fuji 3510 Constlclip',  category: '电影' },
  { slug: 'agfa-precisa-100',      name: '爱克发 Precisa 100', nameEn: 'Agfa Precisa 100', category: '胶片' },
];

const AUDIOS = [
  { slug: 'cc0-bell1',        cat: 'ambience-foley',   name: '铃声 1',   category: '环境音' },
  { slug: 'cc0-cracker1',     cat: 'impact-drum',      name: '爆竹 1',   category: '打击' },
  { slug: 'cc0-switch1',      cat: 'ui-pop-ding',      name: '开关 1',   category: '界面音' },
];

const FONTS = [
  { file: 'inter-regular.woff2',            family: 'Inter',           weight: 400, name: 'Inter Regular',      category: '英文', license: 'OFL' },
  { file: 'lxgw-wenkai-regular.woff2',      family: 'LXGW WenKai',     weight: 400, name: '霞鹜文楷 Regular',   category: '中文', license: 'OFL' },
];

const items = [];

// ---------- 转场：只有配置 + 示意图 ----------
baseFrames();
for (const t of TRANSITIONS) {
  const out = `thumb/transition/${t.engine}.jpg`;
  ff([
    '-i', 'a.png', '-i', 'b.png',
    '-filter_complex', `[0:v][1:v]blend=all_expr='${t.expr}'`,
    '-frames:v', '1', '-q:v', '3', path.join(OUT, out),
  ]);
  items.push({
    id: `transition.${t.engine}`,
    type: 'transition',
    engine: t.engine,
    name: t.name,
    category: t.category,
    thumb: out,
    defaultDuration: t.dur,
    params: {},
    license: 'MIT',
  });
}

// ---------- 滤镜：LUT 数据 + 前后对比图 ----------
for (const f of FILTERS) {
  const srcCube = path.join(SRC, '1_filters', 'color-lut', f.slug, 'filter.cube');
  if (!fs.existsSync(srcCube)) { console.warn('跳过缺失 LUT:', f.slug); continue; }
  const dstCube = path.join(OUT, 'asset/lut', `${f.slug}.cube`);
  fs.copyFileSync(srcCube, dstCube);

  const localCube = path.join(TMP, 'f.cube');
  fs.copyFileSync(srcCube, localCube);
  const out = `thumb/filter/${f.slug}.jpg`;
  ff([
    '-i', 'a.png', '-i', 'a.png',
    '-filter_complex',
    '[0:v]scale=480:135[a];[1:v]scale=480:135,lut3d=f.cube[b];[a][b]vstack=inputs=2',
    '-frames:v', '1', '-q:v', '3', path.join(OUT, out),
  ]);

  const metaPath = path.join(SRC, '1_filters', 'color-lut', f.slug, 'meta.json');
  const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
  items.push({
    id: `filter.${f.slug}`,
    type: 'filter',
    engine: 'lut',
    name: f.name,
    nameEn: f.nameEn,
    category: f.category,
    thumb: out,
    asset: `asset/lut/${f.slug}.cube`,
    bytes: kb(dstCube),
    sha256: sha256(dstCube),
    lutSize: meta.lutSize || 33,
    intensity: 1,
    license: meta.license || 'MIT',
  });
}

// ---------- 字体：woff2 + 无缩略图（前端用文字卡片） ----------
for (const f of FONTS) {
  const src = path.join(SRC, '3_text-templates', 'fonts', f.file);
  if (!fs.existsSync(src)) { console.warn('跳过缺失字体:', f.file); continue; }
  const dst = path.join(OUT, 'asset/font', f.file);
  fs.copyFileSync(src, dst);
  items.push({
    id: `font.${f.file.replace(/\.woff2$/, '')}`,
    type: 'font',
    engine: 'font',
    name: f.name,
    family: f.family,
    weight: f.weight,
    category: f.category,
    thumb: null,
    asset: `asset/font/${f.file}`,
    bytes: kb(dst),
    sha256: sha256(dst),
    license: f.license,
  });
}

// ---------- 音频：mp3 + 波形图 ----------
for (const a of AUDIOS) {
  const src = path.join(SRC, '4_audio-sfx', a.cat, a.slug, 'sound.wav');
  if (!fs.existsSync(src)) { console.warn('跳过缺失音频:', a.slug); continue; }
  const mp3 = path.join(OUT, 'asset/audio', `${a.slug}.mp3`);
  ff(['-i', src, '-codec:a', 'libmp3lame', '-b:a', '128k', mp3]);

  const out = `thumb/audio/${a.slug}.png`;
  const localWav = path.join(TMP, 's.wav');
  fs.copyFileSync(src, localWav);
  ff([
    '-i', 's.wav',
    '-filter_complex',
    "color=c=0x17171a:s=480x270[bg];[0:a]silenceremove=start_periods=1:start_threshold=-45dB,showwavespic=s=480x270:colors=0x6ea8fe[w];[bg][w]overlay",
    '-frames:v', '1', path.join(OUT, out),
  ]);

  let dur = 0;
  try {
    const probe = execFileSync(FF, ['-i', src], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  } catch (e) {
    const m = /Duration:\s*(\d+):(\d+):([\d.]+)/.exec(String(e.stderr || ''));
    if (m) dur = (+m[1]) * 3600 + (+m[2]) * 60 + parseFloat(m[3]);
  }

  items.push({
    id: `audio.${a.slug}`,
    type: 'audio',
    engine: 'audio',
    name: a.name,
    category: a.category,
    thumb: out,
    asset: `asset/audio/${a.slug}.mp3`,
    bytes: kb(mp3),
    sha256: sha256(mp3),
    duration: +dur.toFixed(2),
    license: 'CC0',
  });
}

const manifest = {
  schemaVersion: 1,
  name: 'alili-catalog',
  version: VERSION,
  base: BASE,
  updatedAt: new Date().toISOString(),
  counts: items.reduce((m, i) => (m[i.type] = (m[i.type] || 0) + 1, m), {}),
  items,
};

fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');

console.log('生成完成:', items.length, '条');
for (const [k, v] of Object.entries(manifest.counts)) console.log(`  ${k}: ${v}`);
console.log('输出目录:', OUT);
