# 更新日志

## v3.1.1 — 2026-11-30

- 安卓手机锁定竖屏，扩大品牌与出处链接的触控区域。
- 首页按有已核实素材的主方向展示数量；人物和金句标签直达对应方向。
- 更新网页与安装清单的文案，英语、试卷导航暂为建设中占位页。
- Android versionCode 4；本版没有变更素材内容。

## v3.1.0 — 2026-11-29

### 新增
- 素材结构改为 5 个主方向：科技与人 / 困境与坚持 / 探索与想象 /
  传承与文化 / 人与集体；旧 10 个标签保留为次要标签并映射到主方向
- 人物卡片增加 `fitFor` / `thesis` / `demo` 三段，仅 `reviewed: true` 时展示
- 素材页筛选条只显示有素材的方向并带数量，默认展示前 4 个
- 为原有 11 位人物补三段草稿（`reviewed: false`，待审定）
- 新增 9 位待审人物素材：南仁东、中国空间站、蛟龙号、南极昆仑站、
  塞罕坝、中国援外医疗队、王津、常书鸿、王选

### 修复
- 移除 `PageLayout.css` 与 `index.css` 中的锁视口规则，恢复整页滚动
- 清理 `is-landing`、深色主题、旧数理组件等无用样式

### 变更
- 版本号提升至 **3.1.0**，安卓 versionCode 递增为 3

---

## v3.0.0 — 2026-11-29

**移除数理功能，只保留语文素材。**

### 移除
- 搜题、教学、3D 探索三条链路，及其全部引擎与渲染代码
- Three.js / @react-three/fiber / @react-three/drei
- Workspace / Supabase / Subscription 三个 context
- e2e-test.cjs 与 @playwright/test
- 导航中的深色切换入口（深色模式此前已下线，按钮为空操作）

### 变更
- 路由只保留 `/` 与 `/materials`，旧链接兜底回首页
- 界面改为安静的学习工具风格：底色 `#f4f5f3`、强调色 `#245a52`、
  正文 `#1d2422`、卡片 16px 圆角、触控目标 ≥44px
- 版本号提升至 **3.0.0**，安卓 versionCode 递增为 2

### 验证
- 测试：1 文件 / 5 用例通过（移除前 49 文件 / 563 用例）
- 构建：443 KB / 4 chunk（移除前 2.1 MB / 14 chunk）

删除前代码见标签 `before-remove-math`（`51a9b84`）。

---

## v2.0.0 — 2026-11-24

**定位变更**：从面向公众的商业产品转为个人自用学习工具。

### 变更
- 会话层改为本地 stub：无账号、无云端、无网络请求
- 路由精简为搜题 / 教学 / 探索三条链路，根路径直接进搜题
- 工作区存档改为纯 localStorage
- 导航改为三件套，主题切换移到右上角
- 版本号提升至 2.0.0，重建 README 与文档结构

### 移除
- `api/`、`server/`、`supabase/` 与服务端依赖（拍照 OCR 随之移除）
- 登录、反馈、个人中心、设置、历史、ExamMind、反馈后台等页面
- PPT 导出功能及其依赖（减少约 373 kB）
- `@stripe/stripe-js`、`@supabase/supabase-js`、`@types/multer`
- 根目录 4 个零引用散文件
- 13 个远程分支精简为 1 条主线

### 验证
- 构建通过，`dist` 约 2.0 MB
- 测试 48 文件 / 558 用例全部通过

---

# 以下为 v1.x 商业产品阶段记录（2026-06 至 2026-09，仅作历史）

## 2026-06-06（周六）— 项目初始化

### Commit: `476476a` `fc6f4e2` — init project

**技术选型：**
- React 19.2.7 + Vite 8.0
- Three.js 0.184 + @react-three/fiber 9.6.1 + @react-three/drei 10.7.7
- 纯客户端渲染，无后端

**项目搭建：**
- `npm create vite@latest` 创建 React 模板
- 安装 three、@react-three/fiber、@react-three/drei
- 配置 vite.config.js（端口 5173，自动打开浏览器）

**初始文件结构：**
```
src/
├── main.jsx          # ReactDOM 入口
├── App.jsx           # 根组件
├── App.css           # 布局样式
├── index.css         # 全局样式
```

---

## 2026-06-07（周日）19:26 — 项目配置完善

### Commit: `f2802b0` — add package.json

**改动：**
- 完善 package.json（名称、描述、关键词、author）
- 添加 start.bat 启动脚本（Windows 一键启动）
- 确认依赖版本锁定

---

## 2026-06-07（周日）22:00 — 基础功能

### Commit: `7b895bb` — 基础功能

**这是项目的核心搭建阶段，完成了以下内容：**

#### 1. 几何引擎 (`src/engines/geometryEngine.js`)
- `createGeometry(type, params)` — 根据类型和参数创建 Three.js BufferGeometry
  - 正方体：BoxGeometry
  - 球体：SphereGeometry
  - 圆柱：CylinderGeometry
  - 圆锥：ConeGeometry
  - 棱锥：自定义 TetrahedronGeometry
  - 棱柱：自定义 ExtrudeGeometry
- `getVertexAndEdgeInfo(type, params)` — 计算每种几何体的顶点坐标、棱边索引、顶点标签
- `calculateVolume(type, params)` — 体积计算
- `calculateSurfaceArea(type, params)` — 表面积计算

#### 2. 3D 画布 (`src/components/Canvas3D.jsx`)
- PerspectiveCamera（fov=50，位置 [4,4,6]）
- OrbitControls（旋转、缩放、平移）
- 半透明白色面渲染（opacity 0.38）
- 顶点标签（drei Text + Billboard）
- 棱边线段渲染（lineBasicMaterial）
- Hover 高亮：鼠标悬停时线段变蓝色
- 网格辅助线（GridHelper，后来被移除）

#### 3. 控制面板 (`src/components/ControlPanel.jsx`)
- 几何体选择（6种：正方体、球体、圆柱、圆锥、棱锥、棱柱）
- 大小滑块（0.5 ~ 5.0）
- 显示选项：实体面/纯线框切换、标签显示开关
- 体积/表面积计算与展示

#### 4. 数学工具 (`src/engines/mathUtils.js`)
- `formatNumber(n)` — 数值格式化

#### 5. 题目生成器 (`src/engines/problemGenerator.js`)
- 随机生成题目（后来被移除/重构）

**已解决的问题：**
- Three.js 与 React 生命周期协调
- 顶点标签 Billboard 始终面向相机
- Canvas 填满父容器的 CSS 布局

---

## 2026-06-07（周日）22:17 — 线条控制系统

### Commit: `80c947d` — 线条控制

**新增了完整的线段分类显示控制系统：**

#### 新增文件

**`src/engines/lineDefinitions.js`**（332行）
- 定义每种几何体的所有重要线段（棱边、对角线、高线等）
- 线段分类体系：
  - `棱` — 所有棱边
  - `底面边` / `顶面边` / `侧棱` — 细分棱边
  - `空间对角线` — 体对角线
  - `面对角线` — 面上的对角线
  - `高线` — 几何体的高
  - `辅助构造线` — 辅助线
- `getLineDefinitions(type, params)` — 返回所有线段定义
- `resolvePoint(label, points)` — 标签→坐标解析
- `textbookDefaults(type)` — 教材模式默认可见线段
- 预设操作：显示全部、隐藏全部、教材模式、仅显示棱、含对角线

**`src/components/LineControlPanel.jsx`**（157行）
- 按分类分组的线段 checkbox 列表
- 分类全选/取消
- 单条线段切换
- Hover 联动：鼠标悬停列表项 → 3D 视图高亮对应线段

**`src/components/LineControlPanel.css`**（137行）
- 分类标题样式
- 线段列表项样式
- Hover 高亮样式

#### 修改文件

**`src/App.jsx`**
- 新增 `visibleLines` 状态（Set 类型）
- 新增 `hoveredLine` 状态
- 切换几何体时重置可见线段为"棱"分类
- 传递新状态给 Canvas3D 和 ControlPanel

**`src/components/Canvas3D.jsx`**
- 线段可见性控制：visibleLines.has(key) 决定是否渲染
- Hover 双向联动：3D 视图 ↔ 控制面板列表
- 非可见线段以极淡色渲染（ghost 模式，opacity 0.18）

**`src/constants.js`**
- 添加 GEOMETRY_NAMES、GEOMETRIES、FORMULAS 常量
- 中文名称映射

---

## 2026-06-07（周日）22:58 — 棱长颜色 + 自动连线

### Commit: `8f806ba` — 改棱长颜色+自动连线

**这是功能最丰富的一次提交：**

#### 新增文件

**`src/engines/lineConnector.js`**（319行）— 自动连线引擎
- `parseVertexPair(input, vertexLabels)` — 解析用户输入的顶点对（支持 A' 撇号标签）
- `parseVertexChain(input, vertexLabels)` — 解析顶点序列，支持顺序连线（如 "ACBD" → A→C→C→B→B→D）
- `detectLineType(fromIdx, toIdx, type, params)` — 自动检测线段类型（棱/面对角线/空间对角线/辅助线）
- `getAutocompleteSuggestions(prefix, vertexLabels, existingKeys)` — 自动补全建议
- `getFaces(type)` — 每种几何体的面定义
- `searchLines(query, allLines)` — 线段搜索过滤
- `generateOperationLines(type, operation, params)` — 一键生成辅助线（对角线、高线、中线）

**`src/components/AutoConnect.jsx`**（170行）
- 文本输入框，输入顶点标签
- 自动补全下拉列表
- 键盘导航（↑↓ Enter Escape）
- 顺序连线支持（输入 "ACBD" 一次性连接多段）
- 消息提示（成功/错误）

**`src/components/AutoConnect.css`**（115行）
- 输入框、按钮、下拉列表、消息提示样式

#### 修改文件

**`src/engines/lineDefinitions.js`** — 样式系统
- 新增 `CATEGORY_STYLES`：每种线段分类的颜色、虚线、透明度
  - 棱/底面边/顶面边/侧棱 → 黑色实线 `#1a1a1a`
  - 空间对角线/面对角线 → 灰色虚线 `#888888`
  - 高线 → 深灰虚线 `#666666`
  - 辅助构造线 → 浅灰虚线 `#aaaaaa`
- 新增 `getLineStyle(category)` — 获取样式
- 新增 `getAllVertexPairs(type)` — 所有可能顶点对

**`src/App.jsx`**
- 新增 `customLines` 状态（用户自定义线段）
- 新增 `shownLengthLabels` 状态（长度标签开关）
- 新增 `searchedLine` 状态（搜索文本）
- `mergedLines` = 预定义 + 自定义（useMemo 合并）
- 切换几何体时重置所有新增状态

**`src/components/Canvas3D.jsx`**
- 按线段分类渲染不同颜色/虚线/透明度
- 自定义线段与预定义线段统一渲染
- 持久长度标签（Billboard Text，中点显示 "AB = 4.00"）
- 搜索高亮（蓝色 `#2979ff`）
- 颜色优先级：Hover > 搜索 > 可见 > 隐藏

**`src/components/LineControlPanel.jsx`**（扩充到 239行）
- 集成 AutoConnect 组件
- 快速工具按钮（连接对角线、作高、作中线）
- 搜索输入框（支持线段 ID、分类中文、关键词）
- 长度标签切换（📏 按钮，每条线独立）
- 自定义线段删除按钮（✕）
- 清除自定义按钮
- 搜索匹配计数

**`src/components/LineControlPanel.css`**（扩充到 148行）
- 子区域标题、工具按钮、搜索框、长度标签、删除按钮样式

---

## 2026-06-08（周一）10:23 — 几何体图标优化

### Commit: `87dccef` — 修改几何体图标

**SVG 图标替换 Emoji：**

#### 图标设计 (`src/components/GeometrySelector.jsx`)
- 新增 `GeoIcon` 组件，28×28 viewBox SVG 图标
- 6种几何体各有独立 SVG 设计（全实线 + 透明度区分前后）：
  - **正方体**：等距透视，后面 0.35 透明度，前面实线 1.2px
  - **球体**：圆 + 赤道椭圆 + 经线椭圆
  - **圆柱**：顶底椭圆 + 两条侧边
  - **圆锥**：底椭圆 + 顶点 + 两条母线 + 中心虚线
  - **棱锥**：平行四边形底面 + 4条侧棱 + 顶点圆点
  - **棱柱**：立式三角形，底面实线 + 顶面透明 + 3条垂直侧棱

#### 图标迭代过程（在本次提交中多次调整）
1. **初版**：Emoji 图标 🟦🔵🔷🔺🔻📐
2. **第二版**：SVG 虚线图标（虚线表示被遮挡边）
3. **第三版**：全实线 SVG（用户反馈"虚线位置不对"）
4. **第四版**：调整正方体视角 → 减小偏移量 (5,5)→(3,3)，更朝中间
5. **第五版**：调整棱锥顶点 x 坐标 14→15，避免边线重叠
6. **第六版**：棱柱侧棱严格垂直，不加宽

#### 其他修复
- **棱柱高线修正**：从"顶点到中心"改为"底面中心到顶面中心"（真正的几何高）
- **正方体顶点重排**：从"前后"排列改为"底面→顶面"排列（ABCD 底面，EFGH 顶面）
- **正方体面中心修正**：front:[0,0,s], back:[0,0,-s], left:[-s,0,0], right:[s,0,0], top:[0,s,0], bottom:[0,-s,0], body:[0,0,0]
- **移除直角标记**：用户要求去掉
- **移除 Hover 提示框**：用户要求去掉光标悬停显示棱长的 Billboard
- **移除网格辅助线**：去掉 GridHelper

#### 样式优化 (`src/components/GeometrySelector.css`)
- 2列网格布局
- 蓝色主题色 `#4A90E2`
- Active 状态蓝色背景
- 图标 28×28 + 标签居中

**当前项目结构：**
```
src/
├── main.jsx
├── App.jsx / App.css
├── index.css
├── constants.js
├── engines/
│   ├── geometryEngine.js      # 3D 几何体创建 + 顶点/边计算
│   ├── lineDefinitions.js     # 线段定义 + 分类 + 样式
│   ├── lineConnector.js       # 自动连线引擎
│   └── mathUtils.js           # 数值格式化
└── components/
    ├── Canvas3D.jsx / .css    # Three.js 3D 渲染
    ├── ControlPanel.jsx / .css # 主控制面板
    ├── GeometrySelector.jsx/.css # 几何体选择器 + SVG 图标
    ├── LineControlPanel.jsx/.css # 线条控制面板
    └── AutoConnect.jsx / .css  # 自动连线输入
```

---

## 2026-06-08（周一）11:00 — 手机端适配 + AI 题目生成 + 拍照功能

### Commit: 手机端适配与 AI 功能

**三项重大功能一次性交付：**

---

### 📱 一、手机端响应式布局

**修改文件：**

**`src/App.css`** — 新增 `@media (max-width: 767px)` 媒体查询
- 手机端纵向堆叠：Canvas 50vh + 控制面板 50vh
- 使用 `dvh` 动态视口单位（适配移动浏览器地址栏）
- Canvas 触摸手势支持 `touch-action: pan-x pan-y pinch-zoom`

**`src/index.css`** — 移动端 body 允许滚动
- 桌面端保持 `overflow: hidden`
- 手机端 `overflow: auto` + `-webkit-overflow-scrolling: touch`
- 添加 `touch-action: manipulation` 禁止双击缩放

**`src/components/ControlPanel.css`** — 移动端控制面板样式
- 宽度 100%，去掉左侧边框
- 所有按钮最小 44px（iOS 触摸标准）
- 滑块加粗到 8px，thumb 加大到 24px
- Checkbox 加大到 20×20

**`src/components/GeometrySelector.css`** — 3列网格
- 手机端 `grid-template-columns: repeat(3, 1fr)`
- 按钮最小高度 64px，图标 32×32

**`src/components/LineControlPanel.css`** — 紧凑线条列表
- 线条列表不限高（跟随页面滚动）
- 分类标题 min-height 44px
- 每条线段 min-height 36px
- 搜索框 min-height 44px

**手机端 Tab 导航**（`ControlPanel.jsx` + `ControlPanel.css`）
- 三个 Tab：📐 图形 | 📏 线段 | 🤖 AI
- 仅在 <768px 显示，sticky 吸顶
- 桌面端全部平铺展开

---

### 🧠 二、AI 题目解析引擎

**新增文件：`src/engines/problemParser.js`**（280行）

**核心函数：**
- `parseProblem(text, apiKey)` — 解析文字题目 → 结构化几何数据
- `parseImage(base64Data, mediaType, apiKey)` — 识别图片中的题目文字
- `parseImageToGeometry(base64Data, mediaType, apiKey)` — 组合调用（图片→文字→几何）
- `validateApiKey(apiKey)` — 测试 API Key 有效性

**工作流程：**
1. 先尝试本地快速匹配（正则关键词，零 API 消耗）
2. 匹配置信度 ≥0.9 直接返回，＜0.9 调用 Claude API
3. Claude API 使用精心设计的 System Prompt 提取结构化数据
4. 返回 `{ type, size, labels, highlightLines, annotations, explanation }`

**本地快速匹配支持：**
- 正方体、球体、圆柱、圆锥、棱锥、棱柱 — 6种几何体关键词
- 自动提取数字参数（棱长、半径、高等）
- 提取顶点标注（如 ABCD-EFGH）

**预设示例题目**（6道）：
- 正方体对角线、球体体积、三棱柱高、棱锥侧棱、圆柱截面、圆锥母线

---

### 📷 三、拍照识别功能

**新增文件：`src/components/CameraCapture.jsx`**（100行）

- 使用 `<input type="file" accept="image/*" capture="environment">` 调用系统相机
- 拍照后显示缩略图预览
- 「识别题目」按钮 → 转 base64 → Claude Vision API 识别文字 → 自动生成 3D 图形
- 支持重拍、文件大小限制（10MB）
- 加载/错误/成功状态提示

**新增文件：`src/components/CameraCapture.css`**（125行）
- 虚线边框拍照按钮区域
- 图片预览 + 操作按钮栏
- 消息提示（错误/状态）

---

### 📝 四、题目输入组件

**新增文件：`src/components/ProblemInput.jsx`**（90行）

- 多行文本输入框（自适应高度）
- Ctrl+Enter 快捷提交
- 「生成图形」按钮 + 加载状态
- 预设示例快捷按钮（点击自动填入）
- 错误/成功消息提示

**新增文件：`src/components/ProblemInput.css`**（135行）
- 聚焦蓝色光晕效果
- 圆角药丸式示例按钮
- 移动端 16px 字体（防止 iOS 自动缩放）

---

### 🔑 五、API Key 管理

**新增文件：`src/components/ApiKeySettings.jsx`**（110行）

- 触发按钮：三态显示（未配置🟠 / 已配置🟢 / 点击设置🔑）
- 弹窗 Modal：输入框 + 显示/隐藏切换
- 「测试连接」按钮：调用 validateApiKey 验证
- 保存/清除/取消操作
- 动画入场效果

---

### 🔧 六、App.jsx 与 ControlPanel.jsx 改造

**`src/App.jsx`** 新增：
- `apiKey` 状态 + localStorage 持久化
- `handleApiKeyChange` — 安全的 localStorage 写入
- `handleGeometryGenerated` — AI 解析结果驱动图形生成
  - 自动切换几何体类型和大小
  - AI 高亮线段 → customLines → 自动可见

**`src/components/ControlPanel.jsx`** 新增：
- 集成 ApiKeySettings、ProblemInput、CameraCapture
- `isMobile` 状态 + resize 监听
- `activeTab` 状态控制手机端 Tab 切换
- 三个面板按 Tab 条件渲染

**当前完整项目结构：**
```
src/
├── main.jsx
├── App.jsx / App.css
├── index.css
├── constants.js
├── engines/
│   ├── geometryEngine.js      # 3D 几何体创建 + 顶点/边计算
│   ├── lineDefinitions.js     # 线段定义 + 分类 + 样式
│   ├── lineConnector.js       # 自动连线引擎
│   ├── problemParser.js       # AI 题目解析引擎 ★新增
│   └── mathUtils.js           # 数值格式化
└── components/
    ├── Canvas3D.jsx / .css    # Three.js 3D 渲染
    ├── ControlPanel.jsx / .css # 主控制面板（含 Tab 导航）
    ├── GeometrySelector.jsx/.css # 几何体选择器 + SVG 图标
    ├── LineControlPanel.jsx/.css # 线条控制面板
    ├── AutoConnect.jsx / .css  # 自动连线输入
    ├── ProblemInput.jsx / .css # AI 题目输入 ★新增
    ├── CameraCapture.jsx / .css # 拍照识别 ★新增
    └── ApiKeySettings.jsx      # API Key 管理 ★新增
```

**新增 6 个文件，修改 6 个文件，构建通过（589 modules, 433ms）**

---

## 2026-06-20（周六）— Geometry P0 + EduMind 合并 + 部署治理

### 状态：已修改，待提交 PR

**分支：** `feature/geometry-engine`

### Geometry P0 — 答案优先 + SceneIR 联动

**目标：学生 15 秒内看到答案，30 秒内理解思路。**

#### 新建文件
- `src/components/explanation/AnswerBanner.jsx` — 答案横幅，从 steps 最后一步提取答案，大字高亮展示
- `src/components/explanation/CoreIdeaCard.jsx` — 核心思路卡片，从第一步提取 intuition/content + 知识点标签
- `src/engines/sceneIRTemplate.js` — 顶点/线/面模板注册表（从 main 迁移，431 行）

#### 修改文件
- `src/components/ExplanationPanel.jsx` — **重组渲染顺序**：AnswerBanner → CoreIdeaCard → 分步解析(details 折叠) → 追问 AI
- `src/components/ExplanationPanel.css` — 新增 answer-banner / core-idea-card / ep-details 折叠样式
- `src/pages/WorkspacePage.jsx` — 静态 import `quickMatch` + `generateLocalSteps`（消除每次搜索 300-500ms 动态加载延迟）；新增 `sceneIR` useMemo 状态机；添加 `sceneIR={sceneIR}` prop 到 Canvas3D
- `src/features/solid-geometry/Canvas3D.jsx` — 新增 `sceneIR` prop + derived mapping（highlight/aux/opacity 优先从 sceneIR 读取，null 时回退 visualIntent）

#### 修复
- `src/engines/explanationEngine.js` — 删除重复声明的 `detectProblemType` 函数（内部非导出版本，导致 Rolldown 构建失败）
- `src/engines/sceneIRBuilder.js` — 依赖 sceneIRTemplate.js，此前缺失，现补全

### EduMind 合并 — 从 standalone 项目迁移

**目标：将 archive/exammind 的 ProfilePage + student API + upload API 合并到主项目。**

#### 新建文件
- `src/pages/edumind/ProfilePage.jsx` — 学生画像页（考试次数/学习风格/趋势/优势薄弱/掌握度详情/错误模式），使用主项目 CSS 变量体系，无 Tailwind
- `src/pages/edumind/ProfilePage.css` — 画像页样式
- `server/src/routes/edumind.ts` — 合并 student.ts + upload.ts，6 个端点

#### 修改文件
- `src/App.jsx` — 新增 lazy route `/edumind/profile`
- `src/components/AppNavigation.jsx` — NAV_ITEMS 添加「考试分析」
- `src/components/MobileBottomNav.jsx` — 新增 BarChartIcon +「分析」Tab
- `server/src/index.ts` — 导入 edumindRouter，挂载 `/api/edumind`
- `server/package.json` — 安装 multer（文件上传依赖）

**新增 API 端点：**
| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/edumind/student/profile` | 学生画像（掌握度/优势薄弱/趋势） |
| GET | `/api/edumind/student/mastery` | 知识点掌握度详情 |
| GET | `/api/edumind/student/trends` | 错题模式趋势 |
| POST | `/api/edumind/upload` | 文件上传到 Supabase Storage |
| GET | `/api/edumind/upload/:id/status` | 上传状态查询 |

### 部署治理 — GitHub Pages → Vercel 迁移清理

#### 删除
- `.github/workflows/deploy.yml` — GitHub Pages 部署工作流（已迁移 Vercel）
- `package.json` — 删除 `predeploy`/`deploy` scripts，删除 `gh-pages` devDependency

#### 保留
- `vercel.json` — 以 feature/geometry-engine 版本为准（name: jiheweidu）

#### 修复
- `.gitignore` — 修复 UTF-8 BOM 导致 `node_modules` pattern 不被 Git 识别的问题

### 发布审计

| 项目 | 结果 |
|------|------|
| `npm run build` | ✅ 483ms, 2.0MB dist |
| `npm test` | ✅ 5 files, 91 tests passed |
| `npm audit` | ✅ 0 vulnerabilities |

### 当前未提交的变更

```
20 files modified/added
  Deleted:  .github/workflows/deploy.yml
  Modified: package.json, .gitignore, server/src/index.ts, src/App.jsx,
            src/components/* (4), src/features/.../Canvas3D.jsx,
            src/pages/WorkspacePage.jsx, server/package.json
  Added:    server/src/routes/edumind.ts,
            src/components/explanation/AnswerBanner.jsx,
            src/components/explanation/CoreIdeaCard.jsx,
            src/engines/sceneIRBuilder.js, src/engines/sceneIRTemplate.js,
            src/pages/edumind/ProfilePage.jsx, src/pages/edumind/ProfilePage.css
```

---

## 2026-06-20 — P0.1 修复：补齐缺失的展示项

**分支：** `feature/geometry-engine`
**状态：** 已修改，待提交 PR

### 修复内容

#### 1. 知识点标签（新增）
- 在 CoreIdeaCard 之后、分步解析之前插入 knowledgePoints 区块
- 数据来源 `parsedData.knowledgePoints`（仅读取已有数据）
- 使用 `var(--accent)` / `var(--accent-subtle)` CSS token 渲染药丸标签

#### 2. 分步解析默认折叠
- `<details open>` → `<details>`
- 学生先看答案和核心思路，按需展开步骤

#### 3. AI 推理过程（新增）
- 分步解析之后、追问 AI 之前
- `<details>` 默认折叠，数据来源 `parsedData.aiReasoning`
- 为空不渲染

### Cleanup — 范围收敛

| 操作 | 文件 | 原因 |
|------|------|------|
| 回退 | `src/engines/explanationEngine.js` — `detectProblemType` | 超出范围 |
| 保留（BLOCKED） | `src/engines/sceneIRBuilder.js` | WorkspacePage 直接依赖 |

### 最终 P0 展示顺序

```
1. 答案       (AnswerBanner)
2. 核心思路    (CoreIdeaCard)
3. 知识点      (knowledgePoints 标签)
4. 分步解析    (details, 默认折叠)
5. AI 推理过程 (details, 默认折叠)
```

### 构建状态

```
✓ built in 450ms, 706 modules
```

### Pre-Merge Gate

| 检查 | 结果 |
|------|------|
| 范围检查 | ✅ 无意外文件 |
| 前端路由 | ✅ `/edumind/profile` 正常 |
| API 路由 | ✅ 6端点已配置，requireAuth 生效 |
| 展示顺序 | ✅ P0 五级顺序完整 |
| 构建 | ✅ 450ms |

**合并决策：READY FOR MERGE**

---

## 2026-06-20 — P0 Recovery：EduMind 基础设施恢复

**分支：** `feature/geometry-engine`
**状态：** 已修改，待提交 PR

### 背景
EduMind 代码在 working tree 中从未 commit，archive 操作导致部分文件丢失。审计确认混合状态：edumind.ts 存在（186行），但 service/types/migration/前端页面全部缺失。

### P0 Recovery — 基础设施层

#### 恢复文件

| 文件 | 来源 | 说明 |
|------|------|------|
| `supabase/migrations/009_edumind.sql` | archive/exammind → 适配 | 6表（exams/questions/mistakes/knowledge_mastery/learning_paths/uploads），FK 指向 auth.users |
| `server/src/types/edumind.ts` | 从 exam.service.ts 推导 | 5类型（Exam/ExamAnalysis/LearningPlan/CoachMessage/DailyReminder） |
| `server/src/services/exam.service.ts` | stash@{0} → 适配 | 18函数，640行。import 改为 `getSupabase()` 模式 |
| `src/services/edumind.js` | archive/api.ts → 适配 | 前端 API 客户端，使用 mathviz_token + `/api/edumind/*` |

#### 副作用修改
- `server/src/services/ai.service.ts` — 导出 `callDeepSeek` + `extractJSON`（exam.service.ts 依赖）
- `server/package.json` — 安装 `@types/multer`（edumind.ts 依赖）
- `server/src/types/edumind.ts` — 补充 `start_date` 字段（LearningPlan 类型缺失）

### P1 Frontend Recovery（进行中）

#### 已完成
- `src/pages/EduMindPage.jsx` — Dashboard 页面（archive Dashboard.tsx → JSX + edumind.css）

#### 待恢复
- UploadPage.tsx → ExamUploadPage.jsx
- AnalysisPage.tsx → ExamReportPage.jsx
- LearningPlanPage.tsx → LearningPlanPage.jsx
- MasteryStars.jsx 组件
- ErrorAttributionChart.jsx 组件
- App.jsx 路由：/edumind, /edumind/upload, /edumind/report/:id, /edumind/plan

### 创建 Claude Code Skills

| Skill | 用途 |
|-------|------|
| `exam-analyzer` | 试卷分析：上传→OCR→解析→错题归因 |
| `student-model` | 学生画像：掌握度 + 错误模式 + 趋势 |
| `learning-planner` | 学习计划：7/14/30天路线图 |
| `self-healing` | 自愈：OCR/AI/空数据降级 |

### 构建验证

| 检查 | 结果 |
|------|------|
| Backend `tsc --noEmit` | ✅ PASS |
| Frontend `vite build` | ✅ PASS (460ms) |

| 问题 | 优先级 | 说明 |
|------|--------|------|
| 无测试覆盖 | 中 | 纯手动测试，无单元测试/E2E |
| API Key 纯前端存储 | 中 | 生产环境建议用后端代理 |
| 球体/圆柱/圆锥线段定义较少 | 低 | 曲线体主要靠曲面线框 |
| WebGL lineWidth 限制 | 低 | Windows 上限 1px，通过颜色+透明度模拟 |
| 无错误边界 | 低 | 几何体计算异常时无优雅降级 |
| 移动端拍照需 HTTPS | 注意 | localhost 开发可用，生产部署需 HTTPS |

---

## 环境信息

- **开发环境**：Windows 11 Home China 10.0.22631
- **运行时**：Vite 8.0 + React 19.2.7 + Three.js 0.184
- **AI 服务**：Anthropic Claude API (claude-sonnet-4-6)
- **包管理器**：npm
- **Dev Server**：http://localhost:5175/

---

*最后更新：2026-06-08*
