# 族谱管理系统 — 子任务拆分文档

> 阶段：6A · Phase 3 Atomize
> 日期：2026-07-14
> 状态：待审批

## 任务依赖关系图

```mermaid
graph TD
    subgraph 批次1["第 1 批 · 基础骨架"]
        T1[T1 项目初始化+中式主题+明暗模式]
        T2[T2 数据库 Schema+Supabase]
        T3[T3 用户认证 水墨风]
        T4[T4 成员管理 CRUD 深度中文化]
        T5[T5 关系管理]
        T7[T7 富文本生平 Slate.js]
    end

    subgraph 批次2["第 2 批 · 核心可视化"]
        T6[T6 Living Book 翻书详情页]
        T8[T8 2D 族谱图 金线溯源]
        T10[T10 统计仪表盘 recharts]
    end

    subgraph 批次3["第 3 批 · 沉浸式扩展"]
        T9[T9 3D 关系网 自动巡游]
        T11[T11 历史时间轴]
        T12[T12 迁徙路线地图]
        T13[T13 族谱文档模块]
    end

    subgraph 批次4["第 4 批 · 整合收尾"]
        T14[T14 数据导入导出 Excel CSV]
        T15[T15 高清图片导出]
        T16[T16 全局搜索+筛选]
        T17[T17 响应式适配]
        T18[T18 测试+部署]
    end

    T1 --> T3
    T2 --> T3
    T2 --> T4
    T4 --> T5
    T4 --> T7
    T4 --> T6
    T5 --> T8
    T4 --> T8
    T8 --> T9
    T4 --> T10
    T4 --> T11
    T4 --> T12
    T4 --> T13
    T8 --> T15
    T6 --> T16
    T10 --> T16
    T7 --> T17
    T9 --> T17
    T11 --> T17
    T17 --> T18
    T14 --> T18
```

## 子任务清单

---

### T1: 项目初始化 + 中式主题 + 明暗模式

- **所属批次**：第 1 批
- **输入契约**：Next.js 项目脚手架、Tailwind 配置、shadcn/ui
- **输出契约**：可运行的 Next.js 项目，全局中式主题 + 明暗模式配置完成
- **实现约束**：
  - `npx create-next-app@latest` + TypeScript + Tailwind + App Router
  - 配置自定义色彩系统（朱红/墨黑/宣纸白/古铜/松柏绿/金色等）
  - 引入 shadcn/ui 并覆盖主题为中式风格
  - next-themes 实现明暗主题切换
  - 创建全局布局（Sidebar + Header + 内容区 + 移动端底部导航）
  - 宣纸质感背景、回纹边框装饰
  - 安装核心依赖：@xyflow/react, react-force-graph-3d, recharts, slate, slate-react, html-to-image, lucide-react, leaflet, gsap, lunar-javascript, next-themes
  - ESLint 配置 + TypeScript 严格模式
- **依赖**：无
- **激活 Skill**：`frontend-design` + `ui-styling`

---

### T2: 数据库 Schema + Supabase 配置

- **所属批次**：第 1 批
- **输入契约**：ER 图、7 张表结构定义（见 DESIGN 文档）
- **输出契约**：Supabase 项目配置完成，所有表创建，RLS 策略生效，Storage buckets 初始化
- **实现约束**：
  - 创建 Supabase 项目
  - SQL migrations 创建 7 张核心表（families, members, relations, family_events, family_documents, family_albums, family_memberships）
  - 配置 RLS 策略（基于 family_id + family_memberships.role）
  - 生成 TypeScript 类型到 types/database.ts（`supabase gen types`）
  - 初始化 Storage buckets：avatars, documents, albums, exports
  - 配置 Realtime（监听 members, relations 变更）
  - 创建 lib/supabase/client.ts 和 lib/supabase/server.ts
- **依赖**：无（可与 T1 并行）
- **激活 Skill**：无特定 Skill（Supabase 配置操作）

---

### T3: 用户认证模块（水墨山水风格）

- **所属批次**：第 1 批
- **输入契约**：Supabase Auth 配置
- **输出契约**：登录/注册/密码重置页面可用，Auth middleware 生效
- **实现约束**：
  - 登录页 `/auth/login`：水墨山水背景，居中毛玻璃登录卡片
  - 注册页 `/auth/register`：同风格
  - 密码重置页 `/auth/reset-password`：同风格
  - Auth middleware 保护 /family-tree/* 等私有路由
  - 用户 Session 管理
  - 注册时自动创建 family 记录 + family_memberships（admin 角色）
- **依赖**：T1, T2
- **激活 Skill**：`frontend-design` + `ui-styling`

---

### T4: 成员管理 CRUD（深度中文化）

- **所属批次**：第 1 批
- **输入契约**：members 表、RLS 策略
- **输出契约**：成员列表页、新增/编辑表单可用，支持深度中文化字段
- **实现约束**：
  - 成员列表 `/family-tree`：分页、搜索、按世代/分支/字辈筛选
  - 新增/编辑表单，包含所有字段：
    - 基础：姓名、字（courtesy_name）、性别
    - 字辈：generation_char（下拉选择，来源 families.generation_chars）
    - 日期：birth_year + birth_year_lunar（农历输入组件 LunarDateInput）
    - 地点：birth_place（古地名）+ birth_place_modern（现代地名）
    - 官职：official_title
    - 其他：residence, avatar_url, branch, is_famous, metadata
  - 头像上传（Supabase Storage）
  - 删除确认弹窗
  - 数据缓存（React Query / SWR）
  - 世代自动计算（lib/chinese/generation-calc.ts）
  - UI 文案全中文
- **依赖**：T2, T3
- **激活 Skill**：`ui-styling` + `vercel-composition-patterns`

---

### T5: 关系管理

- **所属批次**：第 1 批
- **输入契约**：relations 表、members 表
- **输出契约**：关系编辑器可用，支持多元关系类型
- **实现约束**：
  - 在成员详情页内嵌关系列表
  - 添加/编辑/删除关系
  - 关系类型选择器（父/母/子/女/配偶/兄弟/姐妹/养父/养母/过继）
  - 配偶关系支持 marriage_year + marriage_year_display
  - is_primary 标记（主妻/续弦）
  - 双向关系自动维护（添加"父→子"时自动创建"子→父"反向记录）
- **依赖**：T2, T4
- **激活 Skill**：`ui-styling`

---

### T6: Living Book 详情页（3D 翻书交互）

- **所属批次**：第 2 批
- **输入契约**：成员数据
- **输出契约**：PC 端书卷翻页 + 移动端全屏卡片交互完成
- **实现约束**：
  - PC 端 `/family-tree/[memberId]`：CSS 3D perspective + GSAP rotateY 翻书
  - 正面（BookFront）：成员档案信息（头像、姓名、字辈、生卒年、官职等）
  - 背面（BookBack）：富文本生平传记（Slate.js 只读模式或链接到编辑器）
  - 书脊阴影、页面纹理（宣纸底色 + 旧纸泛黄效果）
  - 翻页动画：GSAP timeline 控制 perspective(1200px) + rotateY(-180deg)，duration 0.8s
  - 移动端：全屏卡片，左右滑动切换
- **依赖**：T4
- **激活 Skill**：`frontend-design` + `gsap-core` + `gsap-react`

---

### T7: 富文本生平编辑器（Slate.js）

- **所属批次**：第 1 批
- **输入契约**：members.biography_rich JSONB 字段
- **输出契约**：Slate.js 编辑器可编辑/保存生平，阅读模式有毛笔书写动效
- **实现约束**：
  - Slate.js 编辑器集成（components/rich-editor/BiographyEditor.tsx）
  - 工具栏：加粗、斜体、下划线、标题(H1-H3)、引用、有序/无序列表
  - 保存时序列化为 JSON → biography_rich 字段
  - 保存时提取纯文本 → biography_plain 字段（全文搜索用）
  - 阅读模式（ReadingMode.tsx）：
    - 逐字显示文字
    - GSAP 毛笔扫过动效（clip-path 或 stroke-dasharray）
    - 速度可调
- **依赖**：T4
- **激活 Skill**：`frontend-design` + `gsap-core` + `gsap-react`

---

### T8: 2D 族谱图（@xyflow/react + 金线溯源 + 金扇繁衍）

- **所属批次**：第 2 批
- **输入契约**：members + relations 数据
- **输出契约**：2D 族谱图完整可用，含世代标尺、配偶直显、双向高亮交互
- **实现约束**：
  - @xyflow/react 画布渲染 `/family-tree/graph`
  - Dagre 自动布局算法（TB 方向）
  - 配偶直显：夫妻节点并排，中间红线连接
  - 松柏绿瀑布式代际渐变：节点颜色随 generation 深浅渐变（深绿→浅绿）
  - 世代标尺：左侧水墨风竖向刻度（一世祖/二世祖...）
  - "金线溯源"交互：
    - 点击节点 → ancestor-path.ts 递归查父节点 → 高亮祖先路径（金色线条）
    - 非高亮节点降至 0.3 透明度
  - "金扇繁衍"交互：
    - 右键节点 → descendant-path.ts BFS 查子孙 → 高亮子孙扇形路径（金色）
    - 非高亮节点降至 0.3 透明度
  - Hover 显示成员卡片（头像+姓名+生卒年+字辈）
  - 缩放（滚轮）、平移（拖拽）、适应画布按钮
  - 性能：500+ 节点流畅渲染
- **依赖**：T4, T5
- **激活 Skill**：`frontend-design`

---

### T9: 3D 关系网（react-force-graph-3d + 自动巡游）

- **所属批次**：第 3 批
- **输入契约**：members + relations 数据
- **输出契约**：3D 力导向图可交互，自动巡游功能可用
- **实现约束**：
  - react-force-graph-3d 渲染 `/family-tree/graph-3d`
  - 力导向布局：节点按关系力自动排列
  - 节点样式：星空粒子风格（金色=名人/白色=普通/红色=在世）
  - 边样式：半透明线条，标注关系类型
  - 鼠标交互：旋转、缩放、点击节点查看信息
  - 自动巡游 (Auto Tour)：
    - TourControls：选择起点/终点成员（下拉框）
    - shortest-path.ts：BFS 计算最短关系路径
    - camera-flight.ts：沿路径节点生成平滑 Bezier 曲线
    - 逐帧更新 camera.position + camera.lookAt
    - 播放/暂停/速度控制
- **依赖**：T8（复用数据层）
- **激活 Skill**：`frontend-design`

---

### T10: 家族统计仪表盘（recharts）

- **所属批次**：第 2 批
- **输入契约**：members 聚合数据
- **输出契约**：5 类统计图表完整展示
- **实现约束**：
  - `/family-tree/statistics` 页面
  - PopulationOverview：总人数、在世/去世人数、本年新增（数字卡片）
  - GenderPieChart：性别比例 PieChart
  - GenerationTrend：各世代人数 LineChart（折线图）
  - AgeDistribution：年龄段人数 BarChart（柱状图）
  - GenerationCharStats：字辈频率横向 BarChart（每个辈分字的人数）
  - 中式风格图表（配色使用主题色板）
  - GSAP 入场动画
- **依赖**：T4
- **激活 Skill**：`frontend-design` + `gsap-core`

---

### T11: 历史时间轴

- **所属批次**：第 3 批
- **输入契约**：members 生卒年数据 + family_events
- **输出契约**：横向时间轴可展示家族历史跨度
- **实现约束**：
  - `/family-tree/timeline` 页面
  - 自研 SVG/Canvas 横向时间轴
  - 节点：每个成员一条线段（出生→去世），不同颜色区分性别
  - 事件标记：家族大事记在时间轴上标注
  - 缩放级别：世纪 → 年代 → 年份
  - 点击节点跳转成员详情
- **依赖**：T4
- **激活 Skill**：`frontend-design`

---

### T12: 迁徙路线地图

- **所属批次**：第 3 批
- **输入契约**：families.migration_route JSONB
- **输出契约**：迁徙路线可在地图上展示和编辑
- **实现约束**：
  - `/intro/migration` 页面
  - Leaflet + OpenStreetMap 地图
  - 迁徙节点标注（地点+年份，可点击编辑）
  - 连线显示迁徙路线（带箭头方向）
  - 支持添加/删除节点
  - 中式风格地图标注
- **依赖**：T4
- **激活 Skill**：`frontend-design`

---

### T13: 族谱文档模块

- **所属批次**：第 3 批
- **输入契约**：family_documents 表
- **输出契约**：文档列表、创建/编辑页面
- **实现约束**：
  - `/documents` 页面
  - 文档列表（按类型分类：故事/大事记/族规/祭文/家训）
  - Markdown 编辑器 + 预览
  - 文档搜索
- **依赖**：T4
- **激活 Skill**：`ui-styling`

---

### T14: 数据导入导出（Excel/CSV）

- **所属批次**：第 4 批
- **输入契约**：Excel/CSV 模板
- **输出契约**：导入导出功能可用
- **实现约束**：
  - Excel 导入 `/api/import/excel`：xlsx 解析 → 批量创建 members（支持字段映射预览）
  - CSV 导入 `/api/import/csv`：同上
  - Excel 导出 `/api/export/excel`：查询 members → 生成 xlsx 下载
  - CSV 导出 `/api/export/csv`：同上
  - 导入预览 → 确认 → 写入三步流程
  - 导出字段：姓名、字辈、字、性别、出生年、去世年、居住地、官职等
- **依赖**：T4
- **激活 Skill**：`full-output-enforcement`

---

### T15: 高清家族树图片导出

- **所属批次**：第 4 批
- **输入契约**：2D 族谱图组件 (T8)
- **输出契约**：可导出带背景+水印的高清家族树图片
- **实现约束**：
  - html-to-image 捕获 @xyflow 画布 DOM
  - 添加背景（宣纸纹理或自定义颜色）
  - 添加水印（家族名称 + 日期，可配置位置和透明度）
  - 支持自定义分辨率（1x/2x/4x）
  - 上传到 Supabase Storage / 直接下载
- **依赖**：T8
- **激活 Skill**：`frontend-design`

---

### T16: 全局搜索 + 筛选

- **所属批次**：第 4 批
- **输入契约**：members 数据（全文搜索 + 筛选）
- **输出契约**：搜索栏可用，结果实时更新
- **实现约束**：
  - 全局搜索：成员姓名、字、字辈、官职、地点
  - 搜索结果高亮
  - 点击结果跳转成员详情（Living Book）
  - 筛选面板：世代/分支/字辈/性别/在世状态
  - 搜索结果可显示在 2D 族谱图中并定位
- **依赖**：T6, T10
- **激活 Skill**：`ui-styling`

---

### T17: 响应式适配

- **所属批次**：第 4 批
- **输入契约**：所有已完成的页面
- **输出契约**：桌面端 + 平板端 + 移动端适配完成
- **实现约束**：
  - Sidebar → 移动端底部导航栏
  - 2D 族谱图：触摸手势支持（捏合缩放、单指拖拽）
  - 3D 关系网：触摸旋转、捏合缩放
  - 表格 → 小屏卡片布局
  - Living Book：PC 书卷 → 移动端全屏卡片
  - 断点：1024px（平板）、768px（手机横屏）、480px（手机竖屏）
  - 移动端优化导航和工具栏布局
- **依赖**：T7, T9, T11
- **激活 Skill**：`vercel-composition-patterns`

---

### T18: 测试 + 部署

- **所属批次**：第 4 批
- **输入契约**：全部功能模块
- **输出契约**：通过测试、部署上线
- **实现约束**：
  - Playwright E2E 测试：
    - 登录/注册流程
    - 成员 CRUD 流程
    - 2D 族谱图渲染 + 金线溯源/金扇繁衍
    - 3D 图渲染 + 自动巡游
    - Excel 导入导出
    - 图片导出
  - 性能测试：2D 图 500 节点、3D 图 200 节点
  - Vercel 部署配置
  - 环境变量（Supabase URL/Key/Anon Key）
  - 自定义域名（可选）
- **依赖**：T17, T14
- **激活 Skill**：`webapp-testing` + `verification-before-completion`

---

## Skill 激活总览

| 任务 | 主 Skill | 叠加 Skill |
|------|---------|-----------|
| T1 | `frontend-design` | `ui-styling` |
| T2 | — | — |
| T3 | `frontend-design` | `ui-styling` |
| T4 | `ui-styling` | `vercel-composition-patterns` |
| T5 | `ui-styling` | — |
| T6 | `frontend-design` | `gsap-core` + `gsap-react` |
| T7 | `frontend-design` | `gsap-core` + `gsap-react` |
| T8 | `frontend-design` | — |
| T9 | `frontend-design` | — |
| T10 | `frontend-design` | `gsap-core` |
| T11 | `frontend-design` | — |
| T12 | `frontend-design` | — |
| T13 | `ui-styling` | — |
| T14 | `full-output-enforcement` | — |
| T15 | `frontend-design` | — |
| T16 | `ui-styling` | — |
| T17 | `vercel-composition-patterns` | — |
| T18 | `webapp-testing` | `verification-before-completion` |

## 6A 阶段 5 方法论 Skill（全局叠加）

以下 Skill 在开发过程中按需叠加：
- `test-driven-development`：每个功能实现前先写测试
- `systematic-debugging`：遇到 bug 时系统化调试
- `full-output-enforcement`：需要完整代码生成时
