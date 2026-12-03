# alili-catalog

「阿里里剪辑」的线上素材仓库。

**只放数据，不放代码。** 转场算法、滤镜采样、文字渲染这些 shader 全部编译在客户端里；这里只放配置、LUT、字体、音频和缩略图。云端永远不下发可执行代码。

## 结构

```
manifest.json              索引，客户端唯一入口
thumb/transition/*.jpg     转场示意图
thumb/filter/*.jpg         滤镜前后对比（上原图 / 下套 LUT）
thumb/audio/*.png          音频波形图
asset/lut/*.cube           调色 LUT（Adobe Cube 格式）
asset/font/*.woff2         字体
asset/audio/*.mp3          音效与配乐
tools/build-catalog.mjs    生成脚本，从源素材仓批量产出以上内容
```

## manifest 约定

```json
{
  "schemaVersion": 1,
  "version": "1.0.0",
  "base": "https://cdn.jsdelivr.net/gh/xtooou/alili-catalog@main/",
  "items": [
    { "id": "transition.fade", "type": "transition", "engine": "fade", "name": "淡入淡出",
      "thumb": "thumb/transition/fade.jpg", "defaultDuration": 0.5 }
  ]
}
```

- `base` + 相对路径 = 实际地址。换 CDN 只改这一处。
- `engine` 指向**客户端已内置的渲染能力**，不是文件路径。
- `asset` 是云端数据文件，按需下载后缓存到本地。

## 素材类型

| type | engine | 下发内容 | 客户端内置 |
|---|---|---|---|
| transition | 具体算法名 | 示意图、默认时长、参数 | 转场 shader |
| filter | `lut` | `.cube`、对比图、强度默认值 | LUT 采样 shader |
| font | `font` | `.woff2` | 文字渲染器 |
| audio | `audio` | `.mp3`、波形图、时长 | 音频播放 |

## 更新流程

1. 改 `tools/build-catalog.mjs` 里的 `TRANSITIONS` / `FILTERS` / `AUDIOS` / `FONTS` 清单
2. `node tools/build-catalog.mjs`
3. 改 `manifest.json` 的 `version`
4. commit + push，客户端下次启动比对 version 后刷新

## 授权

LUT 来自 YahiaAngelo/Film-Luts（MIT），转场来自 gl-transitions（MIT），音效 CC0，字体 OFL。逐条授权见各 item 的 `license` 字段。
