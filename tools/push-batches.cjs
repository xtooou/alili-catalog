#!/usr/bin/env node
/**
 * push-batches.cjs — 分批提交并推送 alili-catalog（支持断点续跑）
 *
 * 为什么要分批：字体 81MB + 全量素材 117MB 一次 push 容易超时；分批每批 < 50MB，
 * 失败了重跑只会从没成功的那一批继续。
 *
 * 关键顺序：manifest.json 必须放在最后一批推。否则 CDN 上的索引已经列出 1653 条，
 * 但素材文件还没传完，客户端点用会拿到 404。在此之前线上仍是 v1 的 11 条，完全可用。
 *
 * 用法：node tools/push-batches.cjs
 */
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const ROOT = path.resolve(__dirname, '..');
const STATE = path.join(__dirname, '.push-state.json');
const PENDING = path.join(__dirname, '_pending-manifest.json');
const LOG = path.join(process.env.TEMP || '.', 'alili-catalog-upload.log');
const MANIFEST = path.join(ROOT, 'manifest.json');

const log = (s) => {
  const line = `[${new Date().toISOString()}] ${s}`;
  console.log(line);
  try { fs.appendFileSync(LOG, line + '\n'); } catch (_) {}
};

function git(args) {
  return execFileSync('git', args, {
    cwd: ROOT, encoding: 'utf8', timeout: 600000, windowsHide: true,
    env: { ...process.env, GIT_TERMINAL_PROMPT: '0' },
  });
}
const commit = (msg) => git(['-c', 'user.name=alili-catalog', '-c', 'user.email=alili@local.invalid',
  'commit', '-m', msg]);

// 先把新 manifest 挪出版本控制，最后一批再放回来
if (fs.existsSync(MANIFEST) && !fs.existsSync(STATE)) {
  fs.copyFileSync(MANIFEST, PENDING);
  log('已暂存新 manifest 到 tools/_pending-manifest.json（最后一批才发布）');
}

const batches = [
  { name: 'docs+tools', paths: ['tools', 'README.md', 'LICENSES.md'] },
  { name: 'transition+text', paths: ['catalog/transition', 'catalog/text-style', 'catalog/karaoke'] },
  { name: 'filter', paths: ['catalog/filter'] },
  { name: 'audio', paths: ['catalog/audio'] },
  { name: 'sticker', paths: ['catalog/sticker'] },
  { name: 'font-a-m', paths: [] },   // 运行时按目录名填充
  { name: 'font-n-z', paths: [] },
  { name: 'manifest', paths: ['manifest.json'] },
];

// 字体目录按名字分两半，控制单批体积
const fontDir = path.join(ROOT, 'catalog/font');
if (fs.existsSync(fontDir)) {
  const all = fs.readdirSync(fontDir, { withFileTypes: true })
    .filter(d => d.isDirectory()).map(d => d.name).sort();
  const half = Math.ceil(all.length / 2);
  batches.find(b => b.name === 'font-a-m').paths = all.slice(0, half).map(n => `catalog/font/${n}`);
  batches.find(b => b.name === 'font-n-z').paths = all.slice(half).map(n => `catalog/font/${n}`);
}

let done = {};
try { done = JSON.parse(fs.readFileSync(STATE, 'utf8')); } catch (_) {}

for (const b of batches) {
  if (done[b.name]) { log(`SKIP ${b.name} 已推送`); continue; }

  if (b.name === 'manifest') {
    if (!fs.existsSync(PENDING)) { log('FATAL 找不到暂存的 manifest'); process.exit(1); }
    fs.copyFileSync(PENDING, MANIFEST);
  }

  const args = ['add', '-A', '--'];
  for (const p of b.paths) args.push(p);
  try { git(args); }
  catch (e) { log(`FAIL ${b.name} git add: ${e.message}`); process.exit(1); }

  // 没有变更就跳过，避免 empty commit
  let staged = '';
  try { staged = git(['diff', '--cached', '--name-only']).trim(); } catch (_) {}
  if (!staged) { log(`SKIP ${b.name} 无变更`); done[b.name] = true; fs.writeFileSync(STATE, JSON.stringify(done, null, 2)); continue; }

  try {
    commit(`catalog: ${b.name} (全量素材整理 v2)`);
    log(`PUSH ${b.name} 开始（${staged.split('\n').length} 个文件）`);
    git(['push', 'origin', 'HEAD:main']);
    log(`OK   ${b.name} 推送完成`);
  } catch (e) {
    log(`FAIL ${b.name}: ${e.message.slice(0, 400)}`);
    log('断点已保存，重跑本脚本会从这一批继续');
    process.exit(1);
  }
  done[b.name] = true;
  fs.writeFileSync(STATE, JSON.stringify(done, null, 2));
}

log('ALL DONE 全部分批推送完成，manifest 已发布');
