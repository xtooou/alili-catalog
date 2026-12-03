# alili-catalog

在线素材仓库。客户端启动时拉 `manifest.json`，点用才下载本体，本地缓存后走 `media://`。

CDN 根：`https://cdn.jsdelivr.net/gh/xtooou/alili-catalog@main/`

## 目录规范

| 目录 | 条目数 | 源类型 |
|---|---:|---|
| `catalog/audio/` | 447 | audio-sfx |
| `catalog/filter/` | 52 | color-lut, effect-shader |
| `catalog/font/` | 22 | font |
| `catalog/karaoke/` | 15 | karaoke-preset |
| `catalog/sticker/` | 1052 | sticker-animated, sticker-static |
| `catalog/text-style/` | 20 | fancy-style |
| `catalog/transition/` | 34 | transition |

每个素材一个目录：`catalog/<类型>/<slug>/`，里面是主文件（统一命名）+ 可选的 `animation.json`。
每个类型下有一份 `index.json`，列出该类型全部条目与 sha256，方便人肉核对。
`asset/` 与 `thumb/` 是 v1 的 11 条样本及其缩略图，**保留不动**以兼容已保存的工程。

## 新增素材（3 步）

1. 在对应类型下建目录并丢文件，例如 `catalog/filter/my-new-lut/filter.cube`。
   - 目录名即素材 id 的 slug；主文件名用该类型的约定名（见下表）。
   - 可选：在同目录放 `meta.json`，写 `{"name":"显示名","category":"分类","license":"MIT","source":"来源"}`。
   - 不放 `meta.json` 也行，脚本会按目录名自动生成显示名。
2. 在仓库根目录跑 `node tools/build-catalog.cjs`。
   - 脚本会扫描 `catalog/` 里**所有**目录（含手工新增的），重算 sha256 / bytes，重建 `manifest.json`、各类型 `index.json`、`LICENSES.md`。
   - 已有条目保持 id 与路径不变，不会重复上传。
3. `git add -A && git commit -m "新增 XX 素材" && git push`。
   - 大批量可用 `node tools/push-batches.cjs`，按类型分批提交推送，断了能接着跑。

主文件约定名：

| 类型 | 主文件名 |
|---|---|
| transition | `shader.wgsl` |
| filter (LUT) | `filter.cube` |
| filter (特效) | `shader.wgsl` |
| font | `font.woff2` |
| audio | `sound.wav` / `sound.mp3` / 其它音频后缀 |
| sticker | `sticker.svg` / `sticker.png` / `sticker.webp` |
| text-style / karaoke | `preset.json` |

## manifest 字段

`id` `type` `sourceType` `engine` `name` `nameEn` `category` `thumb` `asset` `bytes` `sha256` `license` `source` `tags`。
客户端按 `type` 分页，下载时按 `asset` 取文件并用 `sha256` 校验。

- `transition` 的 `engine` 是渲染层已实现的 6 种引擎之一（dissolve / fade / wipe / zoom / push / spin），
  源 WGSL 作为资产保留，客户端不编译 WGSL —— 预览与导出始终共用同一套 `render(project,t)`。
- `filter` 的 `engine=lut` 走 GPU 3D LUT；`engine=params` 走真实调色参数。
- `text-style` / `karaoke` 的 `engine` 是 `text-preset` / `karaoke`，命中文字预设与逐字动画。

## 当前状态

- 版本 `2.0.0`，共 **1653** 条，更新于 2026-12-03T13:50:54.436Z。
- 源仓库 `editor-assets` 启用 1652 条，本次整理入库 1642 条，跳过 10 条（与 v1 seed 重复或源文件缺失）。
