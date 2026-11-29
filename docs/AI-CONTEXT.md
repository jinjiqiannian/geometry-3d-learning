# 项目上下文（给 AI 助手）

> 任何 AI 接手这个仓库时，先读这一份，不要盲目遍历。
> 最后更新：2026-11-29 ｜ 版本：3.0.0

---

## 一句话

个人自用的**语文作文素材工具**：按新高考方向分类的人物实例与金句。
Web + 安卓 APK，无后端、无账号、无网络请求。

- 仓库：`E:\geometry-3d-learning`
- 分支：`feat/scene-ir-gate`（唯一）
- 路由：`/` 首页、`/materials` 素材库

## 技术栈

| 层 | 选型 |
|---|---|
| 前端 | React 19 + Vite 8，hash 路由 |
| 路由 | React Router DOM 7 |
| 样式 | 原生 CSS + CSS 变量 |
| 测试 | Vitest（1 文件 / 5 用例） |
| 安卓 | Capacitor 8.6.2，JDK 21 + SDK 36 |

**没有**：Three.js、服务端、数据库、登录、支付、AI 调用。

## 全部源文件（24 个）

```
src/
├── main.jsx                       入口，含旧 localStorage 键迁移
├── App.jsx                        路由 + ErrorBoundary + ThemeProvider
├── index.css                      主题变量与全局样式
├── test-setup.js                  vitest setup（被 vitest.config.js 引用）
├── layouts/
│   ├── PageLayout.jsx             导航 + 内容区
│   └── PageLayout.css             滚动与布局（移动端 overflow 有历史坑）
├── pages/
│   ├── HomePage.jsx               今日素材、换一批、方向入口
│   ├── HomePage.css
│   ├── MaterialsPage.jsx          按方向筛选素材
│   ├── MaterialsPage.css
│   └── __tests__/HomePage.test.jsx  5 个用例
├── components/
│   ├── AppNavigation.jsx / .css   顶部导航（首页 / 素材）
│   ├── MobileBottomNav.jsx / .css 底部导航
│   ├── BrandLogo.jsx
│   ├── ErrorBoundary.jsx / .css   错误兜底
│   └── ChunkErrorBoundary.jsx     分包加载失败兜底
├── contexts/
│   └── ThemeContext.jsx           固定浅色，toggleTheme 是空函数
├── data/composition/
│   ├── topics.js                  10 个作文方向
│   ├── characters.json            11 位人物
│   └── quotes.json                2 条金句
└── services/
    └── image.js                   compressComposeImage（历史保留）
```

## 素材数据格式

`characters.json` 每条：

```json
{
  "id": "zhang-guimei",
  "name": "张桂梅",
  "era": "当代",
  "field": "教育",
  "summary": "一句话概括",
  "facts": ["可引用的事实，逐条"],
  "topics": ["persistence", "youth-responsibility"],
  "usableAs": "写作文时怎么用、落点在哪",
  "verified": true,
  "sources": [
    { "title": "…", "publisher": "新华网", "url": "…", "checkedAt": "2026-11-25" }
  ]
}
```

`quotes.json` 字段类似，用 `text` / `author` / `source` 代替 `name` / `facts`。

方向 id 见 `topics.js`：`tech-humanity`、`critical-thinking`、
`youth-responsibility`、`persistence`、`setback-growth`、
`inheritance-innovation`、`ordinary-greatness`、`rules-flexibility`、
`cooperation-competition`、`aesthetics-life`。

## 硬约束

1. **素材不得凭记忆生成。** 必须有 A 级权威来源（新华社、人民日报、央视、
   政府网、教育部、两院官网、正式出版传记年谱），带 `sources[]` 与 `verified`。
   查不到原文出处的名言直接弃用。
2. **不新增、不改写素材内容**，除非用户明确要求并提供来源。
3. 只展示 `verified: true` 的素材。
4. 不引入后端、账号、云同步、AI 调用。
5. 不恢复深色模式（已下线，`toggleTheme` 为空函数）。

## 常见任务 → 改哪里

| 想做的事 | 改这里 |
|---|---|
| 加一条素材 | `src/data/composition/characters.json` 或 `quotes.json`（必须带 sources） |
| 加一个作文方向 | `src/data/composition/topics.js` |
| 改首页布局 | `src/pages/HomePage.jsx` + `.css` |
| 改素材库筛选 | `src/pages/MaterialsPage.jsx` |
| 改导航项 | `AppNavigation.jsx`、`MobileBottomNav.jsx` |
| 改配色 | `src/index.css` 的 `:root` 变量 |
| 改路由 | `src/App.jsx` |

## 不要碰 / 不要读

- `node_modules/`、`dist/`、`android/build/`、`android/app/build/`、`apk/` —— 产物
- `docs/archive/` —— 历史设计文档（动画、几何架构、迁移指南），与现状无关
- `archive/` —— 更早的项目留档
- `content/` —— 旧知识图谱 JSON，当前无引用
- `server/` —— 旧服务端目录，当前无引用
- `.env.local` —— 含本机配置，不读取、不复制

## 命令

```bash
npm run dev      # http://localhost:5173/
npm run build
npm test

# APK
npm run build && npx cap sync android
cd android
export JAVA_HOME="D:/dev-tools/jdk/jdk-21.0.2"
export ANDROID_HOME="D:/dev-tools/android-sdk"
./gradlew.bat assembleDebug
```

## 已知坑

- `cap sync` 清理旧资源可能报 safe-delete 错误，但资源仍会复制；打完包核对
  `assets/public/index.html` 时间戳。
- Capacitor 8 必须用 **JDK 21**。
- `.gitignore` 的 `/archive/` 只匹配顶层；`docs/archive/` 是要入库的。
- `PageLayout.css` 里移动端滚动曾因同特异性规则顺序被覆盖，改动时注意。
