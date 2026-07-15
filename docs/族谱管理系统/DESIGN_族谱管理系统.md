# 族谱管理系统 — 架构设计文档

> 阶段：6A · Phase 2 Architect
> 日期：2026-07-14
> 状态：待审批

## 1. 系统架构总览

采用 Next.js 全栈架构，前后端统一项目，Supabase 作为 BaaS 层，支持 Realtime 实时同步。

```mermaid
graph TB
    subgraph Client["客户端"]
        RSC["Next.js App Router<br/>RSC + Client Components"]
        subgraph Viz["可视化层"]
            G2D["2D 族谱图<br/>@xyflow/react"]
            G3D["3D 关系网<br/>react-force-graph-3d"]
            STA["统计仪表盘<br/>recharts"]
            TL["历史时间轴<br/>SVG/Canvas"]
        end
        subgraph Core["核心模块"]
            MEM["成员管理<br/>+Slate.js"]
            LB["Living Book<br/>3D翻书+GSAP"]
            DOC["族谱文档<br/>Markdown"]
            INT["家族介绍<br/>Leaflet+名人堂"]
        end
    end

    subgraph API["API Layer - Route Handlers"]
        IMP["/api/import<br/>excel/csv"]
        EXP["/api/export<br/>excel/csv/image/gedcom"]
    end

    subgraph Supabase["Supabase BaaS"]
        PG[("PostgreSQL<br/>RLS 行级安全")]
        AUTH["Auth<br/>JWT"]
        STO["Storage<br/>头像/文件/导出"]
        RT["Realtime<br/>多端同步"]
    end

    Client --> API
    Client --> Supabase
    API --> Supabase
    Supabase --> Vercel["Vercel 部署"]
```

## 2. 数据库 Schema 设计

### 2.1 核心表结构

#### families（家族表）

| 字段 | 类型 | 说明 |
|------|------|------|
| id | UUID PK | 家族ID |
| name | VARCHAR(100) | 家族名称（如"李氏"） |
| surname | VARCHAR(50) | 姓氏 |
| description | TEXT | 家族简介 |
| origin_place | VARCHAR(200) | 发源地 |
| founded_year | INT | 始祖年份（公元） |
| founded_year_display | VARCHAR(50) | 始祖年份显示（如"洪武三年"） |
| founder_name | VARCHAR(100) | 始祖姓名 |
| migration_route | JSONB | 迁徙路线 `[{place, year, lat, lng}]` |
| motto | TEXT | 家训 |
| generation_chars | VARCHAR(500) | 字辈用字序列（逗号分隔，如"德,明,志,远,大"） |
| theme | JSONB | 主题配置（明/暗模式、自定义配色） |
| created_by | UUID FK → auth.users | 创建者 |
| created_at | TIMESTAMPTZ | 创建时间 |
| updated_at | TIMESTAMPTZ | 更新时间 |

#### members（成员表）

| 字段 | 类型 | 说明 |
|------|------|------|
| id | UUID PK | 成员ID |
| family_id | UUID FK → families | 所属家族 |
| name | VARCHAR(100) | 姓名 |
| courtesy_name | VARCHAR(100) | 字（如"子厚"） |
| generation_char | VARCHAR(10) | 辈分用字（如"德"） |
| gender | ENUM('male','female','other') | 性别 |
| birth_year | INT | 出生年份（公历） |
| birth_month | INT | 出生月份（可选） |
| birth_day | INT | 出生日期（可选） |
| birth_year_lunar | VARCHAR(50) | 农历出生年（如"光绪二十年"） |
| death_year | INT | 去世年份（可选） |
| death_month | INT | 去世月份（可选） |
| death_day | INT | 去世日期（可选） |
| death_year_lunar | VARCHAR(50) | 农历去世年 |
| is_alive | BOOLEAN DEFAULT true | 是否在世 |
| birth_place | VARCHAR(200) | 出生地（古地名） |
| birth_place_modern | VARCHAR(200) | 出生地（现代地名） |
| death_place | VARCHAR(200) | 去世地 |
| residence | VARCHAR(200) | 居住地 |
| official_title | VARCHAR(200) | 官职/功名（如"进士""举人"） |
| biography_rich | JSONB | 富文本生平（Slate.js JSON） |
| biography_plain | TEXT | 纯文本生平（搜索用，自动同步） |
| generation | INT | 世代（第几世，自动计算） |
| branch | VARCHAR(100) | 分支/房系 |
| avatar_url | TEXT | 头像URL（Supabase Storage） |
| is_famous | BOOLEAN DEFAULT false | 是否名人 |
| sort_order | INT | 排序权重 |
| metadata | JSONB | 扩展元数据 |
| created_at | TIMESTAMPTZ | 创建时间 |
| updated_at | TIMESTAMPTZ | 更新时间 |

#### relations（关系表）

| 字段 | 类型 | 说明 |
|------|------|------|
| id | UUID PK | 关系ID |
| family_id | UUID FK → families | 所属家族 |
| from_member_id | UUID FK → members | 成员A |
| to_member_id | UUID FK → members | 成员B |
| relation_type | ENUM | 关系类型（见下） |
| marriage_year | INT | 结婚年份（配偶专用） |
| marriage_year_display | VARCHAR(50) | 结婚年份显示 |
| notes | TEXT | 备注 |
| is_primary | BOOLEAN DEFAULT true | 是否主关系（原配vs续弦） |
| created_at | TIMESTAMPTZ | 创建时间 |

> `relation_type` 枚举值：`father, mother, son, daughter, spouse, brother, sister, adoptive_father, adoptive_mother, adopted`

#### family_events（家族历史事件表）

| 字段 | 类型 | 说明 |
|------|------|------|
| id | UUID PK | 事件ID |
| family_id | UUID FK → families | 所属家族 |
| title | VARCHAR(200) | 事件标题 |
| description | TEXT | 事件描述 |
| event_year | INT | 事件年份（公历） |
| event_year_display | VARCHAR(50) | 事件年份显示 |
| event_month | INT | 事件月份（可选） |
| event_type | ENUM | 事件类型 |
| location | VARCHAR(200) | 事件地点 |
| related_member_ids | UUID[] | 关联成员 |
| image_url | TEXT | 事件配图 |
| sort_order | INT | 排序权重 |
| created_at | TIMESTAMPTZ | 创建时间 |

> `event_type` 枚举值：`migration, establishment, achievement, disaster, celebration, birth, death, marriage, other`

#### family_documents（族谱文档表）

| 字段 | 类型 | 说明 |
|------|------|------|
| id | UUID PK | 文档ID |
| family_id | UUID FK → families | 所属家族 |
| title | VARCHAR(200) | 文档标题 |
| content | TEXT | 文档内容（Markdown） |
| doc_type | ENUM | 文档类型 |
| author | VARCHAR(100) | 作者/来源 |
| source | VARCHAR(300) | 来源 |
| created_at | TIMESTAMPTZ | 创建时间 |
| updated_at | TIMESTAMPTZ | 更新时间 |

> `doc_type` 枚举值：`story, chronicle, rule, eulogy, motto, other`

#### family_albums（相册表）

| 字段 | 类型 | 说明 |
|------|------|------|
| id | UUID PK | 照片ID |
| family_id | UUID FK → families | 所属家族 |
| member_id | UUID FK → members | 关联成员（可选） |
| title | VARCHAR(200) | 照片标题 |
| description | TEXT | 照片描述 |
| file_path | TEXT | 文件路径（Storage） |
| taken_year | INT | 拍摄年份（可选） |
| taken_year_display | VARCHAR(50) | 拍摄年份显示 |
| sort_order | INT | 排序权重 |
| created_at | TIMESTAMPTZ | 创建时间 |

#### family_memberships（家族成员权限表）

| 字段 | 类型 | 说明 |
|------|------|------|
| id | UUID PK | ID |
| family_id | UUID FK → families | 家族 |
| user_id | UUID FK → auth.users | 用户 |
| role | ENUM('admin','editor','viewer') | 角色 |
| joined_at | TIMESTAMPTZ | 加入时间 |

### 2.2 索引与约束

- `families`: PK(id), INDEX(surname), INDEX(created_by)
- `members`: PK(id), INDEX(family_id), INDEX(generation), INDEX(generation_char), INDEX(branch), INDEX(sort_order), INDEX(name) 全文搜索, GIN(biography_plain) 中文全文索引
- `relations`: PK(id), INDEX(family_id), INDEX(from_member_id), INDEX(to_member_id), UNIQUE(from_member_id, to_member_id, relation_type, is_primary)
- `family_events`: PK(id), INDEX(family_id), INDEX(event_year)
- `family_memberships`: UNIQUE(family_id, user_id)
- 所有表启用 RLS，基于 `family_id` + `family_memberships.role` 隔离

### 2.3 ER 关系图

```mermaid
erDiagram
    families ||--o{ members : "has"
    families ||--o{ relations : "has"
    families ||--o{ family_events : "has"
    families ||--o{ family_documents : "has"
    families ||--o{ family_albums : "has"
    families ||--o{ family_memberships : "has"
    members ||--o{ relations : "from_member"
    members ||--o{ relations : "to_member"
    members ||--o{ family_albums : "depicts"
    auth_users ||--o{ family_memberships : "belongs_to"

    families {
        uuid id PK
        varchar name
        varchar surname
        text description
        varchar origin_place
        int founded_year
        varchar founded_year_display
        varchar founder_name
        jsonb migration_route
        text motto
        varchar generation_chars
        jsonb theme
        uuid created_by FK
    }

    members {
        uuid id PK
        uuid family_id FK
        varchar name
        varchar courtesy_name
        varchar generation_char
        enum gender
        int birth_year
        varchar birth_year_lunar
        int death_year
        varchar death_year_lunar
        boolean is_alive
        varchar birth_place
        varchar birth_place_modern
        varchar residence
        varchar official_title
        jsonb biography_rich
        text biography_plain
        int generation
        varchar branch
        text avatar_url
        boolean is_famous
        jsonb metadata
    }

    relations {
        uuid id PK
        uuid family_id FK
        uuid from_member_id FK
        uuid to_member_id FK
        enum relation_type
        int marriage_year
        boolean is_primary
    }

    family_memberships {
        uuid id PK
        uuid family_id FK
        uuid user_id FK
        enum role
    }
```

### 2.4 RLS 策略示例

```sql
-- members 表 RLS：用户只能操作自己所属家族的成员
CREATE POLICY "members_select" ON members
  FOR SELECT USING (
    family_id IN (
      SELECT family_id FROM family_memberships
      WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "members_insert_update_delete" ON members
  FOR ALL USING (
    family_id IN (
      SELECT family_id FROM family_memberships
      WHERE user_id = auth.uid() AND role IN ('admin', 'editor')
    )
  );
```

## 3. 前端架构

### 3.1 目录结构

```
src/
├── app/                              # Next.js App Router
│   ├── layout.tsx                     # 全局布局（中式主题 + 明暗模式）
│   ├── page.tsx                       # 首页/仪表盘
│   ├── family-tree/                   # 核心模块路由组
│   │   ├── layout.tsx                 # family-tree 共享布局
│   │   ├── page.tsx                   # 成员管理（列表 + 搜索 + CRUD）
│   │   ├── graph/page.tsx             # 2D 族谱图
│   │   ├── graph-3d/page.tsx          # 3D 关系网
│   │   ├── statistics/page.tsx        # 统计仪表盘
│   │   ├── timeline/page.tsx          # 历史时间轴
│   │   └── [memberId]/page.tsx        # 成员详情 (Living Book)
│   ├── intro/
│   │   ├── page.tsx                   # 家族介绍
│   │   └── migration/page.tsx         # 迁徙路线地图
│   ├── documents/page.tsx             # 族谱文档
│   ├── settings/page.tsx              # 家族设置
│   ├── auth/
│   │   ├── login/page.tsx             # 登录（水墨山水风格）
│   │   ├── register/page.tsx          # 注册
│   │   └── reset-password/page.tsx    # 密码重置
│   └── api/
│       ├── import/
│       │   ├── excel/route.ts         # Excel 导入
│       │   └── csv/route.ts           # CSV 导入
│       └── export/
│           ├── excel/route.ts         # Excel 导出
│           ├── csv/route.ts           # CSV 导出
│           ├── image/route.ts         # 高清图片导出
│           └── gedcom/route.ts        # GEDCOM 导出
├── components/
│   ├── ui/                            # shadcn/ui 组件（中式主题）
│   ├── layout/
│   │   ├── Sidebar.tsx                # 侧边导航
│   │   ├── Header.tsx                 # 顶部栏（含主题切换）
│   │   ├── MobileNav.tsx              # 移动端底部导航
│   │   └── Footer.tsx                 # 页脚
│   ├── graph-2d/                      # 2D 族谱图组件
│   │   ├── FamilyTreeCanvas.tsx       # @xyflow 画布容器
│   │   ├── TreeNode.tsx               # 树节点（中式风格，配偶并排）
│   │   ├── TreeControls.tsx           # 缩放/重置/导出控件
│   │   ├── GenerationRuler.tsx        # 世代标尺（水墨风）
│   │   ├── AncestorHighlight.tsx      # 金线溯源逻辑
│   │   ├── DescendantHighlight.tsx    # 金扇繁衍逻辑
│   │   ├── SpouseConnector.tsx        # 配偶连线（红线）
│   │   ├── MemberCard.tsx             # 悬停成员卡片
│   │   └── dagre-layout.ts            # Dagre 自动布局配置
│   ├── graph-3d/                      # 3D 关系网组件
│   │   ├── ForceGraph3D.tsx           # react-force-graph-3d 容器
│   │   ├── AutoTour.tsx               # 自动巡游逻辑
│   │   ├── TourControls.tsx           # 巡游控件
│   │   └── NodeTooltip3D.tsx          # 3D 节点悬浮信息
│   ├── statistics/                    # 统计仪表盘组件
│   │   ├── PopulationOverview.tsx     # 人口概览卡片
│   │   ├── GenderPieChart.tsx         # 性别比例饼图
│   │   ├── GenerationTrend.tsx        # 世代增长趋势
│   │   ├── AgeDistribution.tsx        # 年龄分布柱状图
│   │   └── GenerationCharStats.tsx    # 字辈频率统计
│   ├── timeline/                      # 时间轴组件
│   │   ├── HistoryTimeline.tsx        # 横向时间轴
│   │   ├── TimelineNode.tsx           # 时间轴节点
│   │   └── TimelineControls.tsx       # 缩放控件
│   ├── member/                        # 成员管理组件
│   │   ├── MemberForm.tsx             # 成员编辑表单
│   │   ├── MemberList.tsx             # 成员列表
│   │   ├── MemberAvatar.tsx           # 成员头像
│   │   ├── MemberSearch.tsx           # 成员搜索
│   │   └── RelationList.tsx           # 关系列表
│   ├── living-book/                   # Living Book 详情页
│   │   ├── BookPage3D.tsx             # 3D 翻书交互（PC）
│   │   ├── BookPageCard.tsx           # 全屏卡片（移动端）
│   │   ├── BookFront.tsx              # 正面：档案信息
│   │   ├── BookBack.tsx               # 背面：生平传记
│   │   └── BookAnimation.tsx          # GSAP 翻书动画
│   ├── rich-editor/                   # Slate.js 富文本编辑器
│   │   ├── BiographyEditor.tsx        # 生平编辑器
│   │   ├── Toolbar.tsx                # 工具栏
│   │   ├── ReadingMode.tsx            # 阅读模式（GSAP 毛笔动效）
│   │   ├── BrushStrokeAnimation.tsx   # 毛笔扫过动效
│   │   └── slate-config.ts            # Slate 配置
│   ├── intro/                         # 家族介绍组件
│   │   ├── MigrationMap.tsx           # 迁徙路线地图
│   │   ├── HallOfFame.tsx             # 名人堂
│   │   └── FamilyMotto.tsx            # 家训展示
│   ├── theme/                         # 主题
│   │   ├── ThemeProvider.tsx          # 明暗主题 Provider
│   │   └── ThemeToggle.tsx            # 主题切换
│   └── shared/
│       ├── SearchBar.tsx              # 全局搜索
│       ├── FilterPanel.tsx            # 筛选面板
│       ├── ImageViewer.tsx            # 图片查看器
│       ├── Watermark.tsx              # 水印组件
│       └── LunarDateInput.tsx         # 农历日期输入
├── lib/
│   ├── supabase/
│   │   ├── client.ts                  # 浏览器端客户端
│   │   ├── server.ts                  # 服务端客户端
│   │   ├── middleware.ts              # Auth 中间件
│   │   └── realtime.ts                # Realtime 订阅
│   ├── import-export/
│   │   ├── excel-parser.ts            # Excel 解析
│   │   ├── csv-parser.ts              # CSV 解析
│   │   ├── excel-generator.ts         # Excel 生成
│   │   ├── csv-generator.ts           # CSV 生成
│   │   ├── image-exporter.ts          # 图片导出
│   │   └── gedcom-generator.ts        # GEDCOM 生成
│   ├── tree/
│   │   ├── dagre-layout.ts            # Dagre 布局封装
│   │   ├── ancestor-path.ts           # 祖先路径（金线溯源）
│   │   ├── descendant-path.ts         # 子孙路径（金扇繁衍）
│   │   ├── generation-colors.ts       # 松柏绿渐变色
│   │   └── tree-data-builder.ts       # 数据 → @xyflow 节点/边
│   ├── graph-3d/
│   │   ├── graph-data-builder.ts      # 数据 → 3D 图数据
│   │   ├── shortest-path.ts           # BFS 最短路径
│   │   └── camera-flight.ts           # 相机飞行路径
│   ├── chinese/
│   │   ├── lunar-date.ts              # 农历转换
│   │   ├── era-name.ts                # 年号纪年转换
│   │   ├── generation-calc.ts         # 世代自动计算
│   │   └── chinese-utils.ts           # 中文工具函数
│   └── utils.ts                       # 通用工具
├── styles/
│   ├── chinese-theme.css              # 中式主题覆盖
│   ├── chinese-patterns.css           # 水墨/回纹/云纹图案
│   ├── book-3d.css                    # Living Book 3D 样式
│   ├── brush-animation.css            # 毛笔书写动效
│   └── globals.css                    # 全局样式
├── hooks/
│   ├── useFamilyTree.ts               # 家族树数据
│   ├── useMembers.ts                  # 成员 CRUD
│   ├── useRealtime.ts                 # Realtime 订阅
│   ├── useTheme.ts                    # 主题切换
│   └── useLunarDate.ts                # 农历日期
├── types/
│   ├── database.ts                    # Supabase 生成类型
│   ├── member.ts                      # 成员类型
│   ├── relation.ts                    # 关系类型
│   ├── slate.ts                       # Slate.js 类型
│   └── index.ts                       # 通用导出
└── public/
    ├── patterns/
    │   ├── rice-paper.svg             # 宣纸纹理
    │   ├── cloud-pattern.svg          # 云纹图案
    │   ├── greek-key.svg              # 回纹图案
    │   └── ink-wash.svg               # 水墨山水背景
    └── fonts/                         # 自托管字体
```

### 3.2 中式传统主题设计规范

**色彩系统（Tailwind 自定义色板）：**

```css
colors:
  vermilion:      #8B2500  /* 朱红 — 主色/强调/按钮 */
  ink:            #1A1A2E  /* 墨黑 — 文字/深色背景 */
  rice-paper:     #F5F0E8  /* 宣纸 — 浅色页面背景 */
  bronze:         #B87333  /* 古铜 — 装饰/边框 */
  jade:           #00A86B  /* 翠玉 — 成功/在线 */
  indigo-blue:    #3F51B5  /* 靛蓝 — 信息/链接 */
  gold:           #D4AF37  /* 金色 — 名人/金线溯源 */
  cloud-white:    #FAFAF5  /* 云白 — 卡片背景 */
  ash-gray:       #6B7280  /* 灰烬 — 次要文字 */
  pine-green:     #2D5016  /* 松柏绿 — 2D族谱图代际渐变基色 */
  pine-mid:       #3A6B1E  /* 松柏中绿 */
  pine-light:     #5A9E3A  /* 松柏浅绿 */

/* 暗色模式 */
  dark-bg:        #0F0F1A  /* 墨色深底 */
  dark-card:      #1A1A2E  /* 墨色卡片 */
  dark-border:    #2A2A3E  /* 深色边框 */
```

**字体：**
- 标题：`"Noto Serif SC", "Source Han Serif CN", "STSong", serif`
- 正文：`"Noto Sans SC", "Source Han Sans CN", "PingFang SC", system-ui, sans-serif`
- 书法装饰：`"Ma Shan Zheng", "ZCOOL KuaiLe", "STXingkai", cursive`
- 数字/代码：`"Noto Sans SC Mono", monospace`

**装饰元素：**
- 页面边框：双线回纹边框（CSS/SVG）
- 分隔线：云纹 SVG 图案
- 背景纹理：宣纸质感（CSS noise + SVG pattern）
- 章节标题：竖排文字装饰条
- 按钮：朱红底白字，圆角 4px，hover 加深
- 登录页：水墨山水背景，居中登录卡片

**松柏绿瀑布式代际渐变（2D 族谱图）：**
- 一世祖（根节点）：深松柏绿 `#2D5016`
- 随世代递增，颜色逐渐变浅
- 末代节点：浅松柏绿 `#5A9E3A`
- 配偶节点：同世代颜色，红色边框区分

**金线溯源/金扇繁衍交互：**
- 高亮路径线条：金色 `#D4AF37`
- 高亮节点边框：金色发光（box-shadow + opacity）
- 非高亮节点：透明度降至 0.3

### 3.3 页面路由规划

| 路由 | 页面 | 核心技术 | 说明 |
|------|------|---------|------|
| `/` | 首页/仪表盘 | recharts | 家族概览、快捷入口 |
| `/auth/login` | 登录页 | — | 水墨山水风格 |
| `/auth/register` | 注册页 | — | 同风格 |
| `/auth/reset-password` | 密码重置 | — | 同风格 |
| `/family-tree` | 成员管理 | shadcn/ui | 列表 + 搜索 + CRUD |
| `/family-tree/graph` | 2D 族谱图 | @xyflow + Dagre | 金线溯源 + 金扇繁衍 |
| `/family-tree/graph-3d` | 3D 关系网 | force-graph-3d | 自动巡游 |
| `/family-tree/statistics` | 统计仪表盘 | recharts | 5 类图表 |
| `/family-tree/timeline` | 历史时间轴 | SVG/Canvas | 缩放时间轴 |
| `/family-tree/[memberId]` | 成员详情 | Living Book + Slate.js | 翻书 + 富文本 |
| `/intro` | 家族介绍 | Leaflet + recharts | 迁徙 + 名人 + 家训 |
| `/documents` | 族谱文档 | Markdown | 文档编辑 |
| `/settings` | 家族设置 | shadcn/ui | 设置/导出/权限 |

## 4. 关键技术决策

### 4.1 2D 族谱图可视化

- **选型**：@xyflow/react + Dagre
- **理由**：成熟的节点/边渲染、缩放平移交互，Dagre 实现自动层级布局
- **布局**：Dagre directed graph（TB 方向），配偶节点并排
- **交互**：
  - zoom/pan（内置）
  - 点击节点 → `ancestor-path.ts` 计算祖先路径 → 金线高亮
  - 右键节点 → `descendant-path.ts` 计算子孙路径 → 金扇高亮
  - hover → 成员卡片
- **导出**：html-to-image 序列化为 PNG + 水印

### 4.2 3D 关系网

- **选型**：react-force-graph-3d（基于 Three.js）
- **自动巡游**：
  1. 用户选择起点和终点
  2. `shortest-path.ts` BFS 计算最短路径
  3. `camera-flight.ts` 生成 Bezier 曲线飞行路径
  4. 逐帧更新 camera.position + lookAt
- **节点样式**：金色=名人，白色=普通，红色=在世

### 4.3 Living Book 详情页

- **PC 端**：CSS 3D transform + GSAP 翻书
  - 两页结构：正面（档案信息）+ 背面（Slate.js 生平）
  - GSAP 控制 perspective + rotateY 动画
  - 书脊阴影、宣纸底色 + 旧纸泛黄
- **移动端**：全屏卡片，左右滑动切换
- **毛笔书写动效**（GSAP）：
  - 逐字显示
  - 每字符出现时毛笔笔画扫过（GSAP + clip-path/stroke-dasharray）

### 4.4 Slate.js 富文本生平

- **选型理由**：高度可定制、轻量、JSON 序列化（存 biography_rich JSONB）
- **工具栏**：加粗、斜体、下划线、标题(H1-H3)、引用、有序/无序列表
- **搜索同步**：保存时提取纯文本到 biography_plain（全文搜索）

### 4.5 字辈统计

- 按 `generation_char` GROUP BY 计算每个辈分字人数
- 按 generation 分层展示各世代人口
- recharts BarChart 横向柱图

### 4.6 农历/公历双模式

- 使用 `lunar-javascript` 库
- 存储：公历年份 (INT) + 农历显示文本 (VARCHAR)
- 显示：默认公历，可切换农历模式

### 4.7 明暗主题

- `next-themes` 库
- CSS variables 驱动色彩切换
- 明：宣纸白底 + 墨黑文字 / 暗：墨色底 + 云白文字
- 持久化到 localStorage + families.theme

### 4.8 实时同步

- Supabase Realtime 监听 members/relations 表变更
- 增删改操作自动推送 UPDATE 到所有在线客户端
- 2D/3D 图自动重绘

### 4.9 GSAP 动效体系

- **gsap-core**：基础动画 API
- **gsap-react**：useGSAP hook + React 生命周期适配
- **gsap-scrolltrigger**：滚动驱动动画（页面过渡）
- 应用场景：
  - Living Book 翻书动画（gsap-core + gsap-react）
  - 毛笔书写动效（gsap-core + gsap-react）
  - 页面切换淡入（gsap-scrolltrigger）
  - 统计图表入场动画（gsap-core）

## 5. 接口规范

### 5.1 API Route Handlers

```
POST   /api/import/excel        — Excel 导入（批量成员）
POST   /api/import/csv          — CSV 导入
GET    /api/export/excel        — 导出成员为 Excel
GET    /api/export/csv          — 导出成员为 CSV
POST   /api/export/image        — 导出家族树高清图片（带水印）
GET    /api/export/gedcom       — 导出 GEDCOM 5.5.1
```

### 5.2 Supabase Client 使用

- 客户端：`createBrowserClient()` — Client Components + Realtime
- 服务端：`createServerClient()` — Server Components + Route Handlers
- 类型安全：`supabase gen types typescript` → `types/database.ts`

### 5.3 图片导出 API

```typescript
POST /api/export/image
Body: {
  familyId: string;
  width?: number;      // 默认 1920
  height?: number;     // 默认 1080
  watermark?: string;  // 水印文字
  background?: string; // 背景色/纹理
}
Response: { imageUrl: string }  // Supabase Storage URL
```

## 6. 数据流架构

```mermaid
sequenceDiagram
    participant U as 用户
    participant C as Client Component
    participant S as Server Component
    participant SB as Supabase
    participant RT as Realtime

    U->>C: 操作成员（增删改）
    C->>SB: Supabase Client 直接操作
    SB->>RT: 触发变更事件
    RT->>C: 推送 UPDATE 事件
    C->>C: 自动刷新数据 + 重绘图
    
    Note over C,S: 页面加载时
    U->>S: 访问页面
    S->>SB: 查询数据（RLS 过滤）
    SB->>S: 返回数据
    S->>C: 渲染 Server Component
    C->>U: 展示页面
```

## 7. 安全策略

- **RLS 行级安全**：所有表基于 `family_id` + `family_memberships.role` 隔离
- **Auth**：Supabase Auth JWT，middleware 保护私有路由
- **Storage**：头像/文件上传走 Supabase Storage，带签名 URL
- **输入校验**：API Route 层校验请求体，Zod schema 验证
- **XSS 防护**：Slate.js 富文本序列化为受控 HTML，禁止 dangerouslySetInnerHTML
