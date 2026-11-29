# 即懂 · 语文素材工具 — 开发约定

## 项目是什么

个人自用的**语文作文素材工具**：按新高考方向分类的人物实例与金句。
打开即看今日素材，写作文时按主题翻素材库。

- 仓库：`E:\geometry-3d-learning`
- 分支：`feat/scene-ir-gate`（唯一分支）
- 版本：`3.0.0`
- 形态：Web（Vite）+ 安卓 APK（Capacitor 8）

**历史**：v1.x 是数理学习产品，v2.0.0 转自用，v3.0.0 移除搜题/教学/3D，
只保留语文素材。删除前的完整代码在标签 `before-remove-math`。

## 技术栈

| 层 | 选型 |
|---|---|
| 前端 | React 19 + Vite 8，hash 路由 |
| 路由 | React Router DOM 7 |
| 样式 | 原生 CSS + CSS 变量（`src/index.css`） |
| 测试 | Vitest + Testing Library（1 文件 / 5 用例） |
| 安卓 | Capacitor 8.6.2，JDK 21 + Android SDK 36 |
| 数据 | 素材内置在应用包内，无后端、无账号、无网络请求 |

**没有**：Three.js、服务端、数据库、登录、支付、AI 调用。

## 目录

```
src/
├── App.jsx                路由：/ 与 /materials
├── index.css              主题变量
├── pages/
│   ├── HomePage.jsx       今日素材 + 换一批 + 方向入口
│   └── MaterialsPage.jsx  按方向筛选
├── components/            导航、Logo、错误边界
├── contexts/ThemeContext  固定浅色主题
├── data/composition/      topics.js / characters.json / quotes.json
├── services/image.js      图片压缩（历史保留）
└── layouts/PageLayout     布局与滚动
docs/
├── task-cards.md          任务卡
├── DECISIONS.md           决策与踩坑
├── CHANGELOG.md           更新日志
├── AI-CONTEXT.md          AI 源码地图
└── archive/               历史设计文档（动画、几何架构、迁移指南）
```

## 硬约束

1. **素材内容不得凭记忆生成。** 人物事迹与名言必须有 A 级权威来源
   （新华社、人民日报、央视、政府网、教育部、两院官网、正式出版传记年谱），
   带 `sources[]` 与 `verified`。查不到原文出处的名言直接弃用。
2. **不新增、不改写素材内容**，除非用户明确要求并提供来源。
3. 只展示 `verified: true` 的素材。
4. 数据纯本地，不引入后端、账号、云同步。
5. 深色模式已下线，`ThemeContext.toggleTheme` 是空函数，不要恢复入口。

## 界面规范

- 底色 `#f4f5f3`，卡片 `#ffffff`、16px 圆角
- 强调色 `#245a52`，正文 `#1d2422`
- 触控目标不小于 44px
- 移动端优先，禁止横向溢出

## 编码规范

- 函数组件 + Hooks；可选链与空值合并防空指针
- CSS 用变量，不用 `!important`
- 复杂逻辑抽到独立文件
- 提交前缀：`feat` / `fix` / `refactor` / `docs` / `style` / `chore`

## 构建与验证

```bash
npm install
npm run dev        # http://localhost:5173/
npm run build
npm test
```

每完成一个改动：`npm test` + `npm run build` 全绿才算完成。

### 打 APK

```bash
npm run build
npx cap sync android
cd android
export JAVA_HOME="D:/dev-tools/jdk/jdk-21.0.2"
export ANDROID_HOME="D:/dev-tools/android-sdk"
./gradlew.bat assembleDebug
```

## 已知坑

- `npx cap sync android` 清理旧资源时可能报 safe-delete 错误，但资源仍会复制；
  打完包必须核对 `assets/public/index.html` 的时间戳。
- Capacitor 8 要求 **Java 21**，JDK 17 会报「无效的源发行版: 21」。
- Gradle 官方源在本机 10 秒超时，已改用腾讯云镜像。
- `.gitignore` 的 `/archive/` 只匹配顶层；`docs/archive/` 需要入库，不要写成 `archive/`。
- CSS 同特异性规则后者覆盖前者，改布局时注意顺序。
