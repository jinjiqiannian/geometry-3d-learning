# 即懂 · 语文素材工具

个人自用的语文作文素材工具：**按新高考方向分类的人物实例与金句**，
每条素材都带权威来源与适用方向。

无账号体系、无云端同步、无商业化，数据全部留在本机。

| 项 | 值 |
|---|---|
| 形态 | Web（Vite 构建）+ 安卓 APK（Capacitor 套壳） |
| 数据 | 纯本地，素材内置在应用包里 |
| 当前版本 | **v3.1.1** |
| 仓库 | https://github.com/jinjiqiannian/geometry-3d-learning |
| 主分支 | `feat/scene-ir-gate` |

> v1.x 是面向公众的数理学习产品；v2.0.0 转为个人自用。
> **v3.0.0 进一步收窄：移除搜题、教学、3D 探索，只保留语文素材。**
> 删除前的完整代码保存在标签 `before-remove-math`（`51a9b84`）。
> 原因见 [`docs/DECISIONS.md`](docs/DECISIONS.md) D6。

---

## 当前状态

```
npm run build   -> ✓ built in 4.34s，dist 443 KB，4 个 chunk
npm test        -> 1 file / 5 tests passed
```

**已实现**

- **首页**：今日素材（一条人物 + 一条金句），按日期轮换，「换一批」可翻下一条
- **素材库**（`#/materials`）：按 5 个主方向筛选，只显示有素材的方向并带数量；
  卡片依次为 人名 → 适合什么题 → 论点句 → 示范段落 → 事实与来源（折叠）
- **素材内容**：11 位已核实人物 + 2 条金句 + 9 位待审人物；
  人物另有 `fitFor` / `thesis` / `demo` 三段，仅 `reviewed: true` 时展示

**已移除**

- 搜题解题、知识讲解、3D 探索台
- Three.js / React Three Fiber / drei 及其全部引擎代码
- 账号、订阅、服务端、PPT 导出

---

## 素材标准（不可违反）

1. 人物事迹与名言**必须**联网找到 A 级权威来源：
   新华社、人民日报、央视、中国政府网、教育部、两院官网、正式出版传记年谱
2. 百科、知乎、公众号、素材网站只能当检索线索，**不作依据**
3. 每条素材必须带 `sources[]`（标题 / URL / 发布方 / 核实日期）与 `verified`
4. 引语须为原文；查不到原始出处的名言**直接弃用**，不得凭记忆补写
5. 只展示 `verified: true` 的素材

详见 `docs/DECISIONS.md` D4。

---

## 怎么用

打开首页看今日素材，点方向标签进素材库筛选，写作文时按主题翻。

| 页面 | 路径 |
|---|---|
| 首页 | `#/` |
| 素材库 | `#/materials` |
| 旧链接 | `#/search` `#/teach` `#/explore` 会兜底回首页 |

---

## 环境

| 项 | 值 |
|---|---|
| Node | v22.22.2 |
| npm | 10.9.7 |
| JDK | **21.0.2** — `D:\dev-tools\jdk\jdk-21.0.2` |
| Android SDK | `D:\dev-tools\android-sdk`（platform 36、build-tools 36.0.0） |
| 开发地址 | http://localhost:5173/ |

**注意**：Capacitor 8 要求 **Java 21**，JDK 17 会在 `compileDebugJavaWithJavac` 报
「无效的源发行版: 21」。

---

## 怎么构建

```bash
npm install
npm run dev        # http://localhost:5173/
npm run build      # 生产构建到 dist/
npm test           # 单元测试
```

### 打安卓 APK

```bash
npm run build
npx cap sync android

cd android
export JAVA_HOME="D:/dev-tools/jdk/jdk-21.0.2"
export ANDROID_HOME="D:/dev-tools/android-sdk"
./gradlew.bat assembleDebug

# 产物：android/app/build/outputs/apk/debug/app-debug.apk
```

Gradle 分发源已改为腾讯云镜像（`android/gradle/wrapper/gradle-wrapper.properties`）。

**坑**：`npx cap sync android` 在清理旧资源时可能报 safe-delete 错误，但资源仍会复制；
打完包务必核对 `assets/public/index.html` 的时间戳。

---

## 目录结构

```
src/
├── App.jsx                路由：/ 与 /materials
├── index.css              主题变量（底色 #f4f5f3 / 强调 #245a52）
├── pages/
│   ├── HomePage.jsx       首页：今日素材 + 换一批 + 方向入口
│   └── MaterialsPage.jsx  素材库：按方向筛选
├── components/            导航、Logo、错误边界
├── contexts/ThemeContext  固定浅色主题
├── data/composition/      topics.js / characters.json / quotes.json
├── services/image.js      图片压缩（保留自旧拍照链路）
└── layouts/PageLayout     布局与滚动
docs/
├── task-cards.md          任务卡（T17 记录本次转型）
├── DECISIONS.md           决策与踩坑（D6 为本次移除）
├── CHANGELOG.md           更新日志
├── AI-CONTEXT.md          AI 助手用的源码地图
└── archive/               历史设计文档（动画、几何架构、迁移指南）
```

---

## 数据与隐私

- 素材内置在应用包内，不联网、不上传
- 没有账号、没有历史记录、没有 API Key
- 仓库内 `.env.local` 含本机配置，不读取、不复制、不写入文档

---

## 文档索引

| 文件 | 作用 |
|---|---|
| `docs/task-cards.md` | 任务卡与验收标准 |
| `docs/DECISIONS.md` | 决策记录（D6：移除数理功能） |
| `docs/CHANGELOG.md` | 更新日志 |
| `docs/AI-CONTEXT.md` | 给 AI 助手的源码地图 |
