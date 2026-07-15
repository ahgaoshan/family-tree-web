import { Sidebar } from "@/components/layout/Sidebar";
import { Header } from "@/components/layout/Header";
import { MobileNav } from "@/components/layout/MobileNav";

export default function Home() {
  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <div className="flex flex-1 flex-col">
        <Header />
        <main className="flex-1 p-6 pb-20 lg:pb-6">
          <div className="mx-auto max-w-6xl space-y-8">
            {/* 标题区 */}
            <section className="text-center space-y-3 animate-fade-in-up">
              <h1 className="font-serif text-4xl font-bold text-primary lg:text-5xl">
                家族族谱管理系统
              </h1>
              <p className="font-brush text-2xl text-secondary">
                承前启后 继往开来
              </p>
              <p className="text-muted-foreground max-w-2xl mx-auto">
                深度中文化、多维可视化的家族族谱管理系统，融合中式传统美学与现代 Web 技术
              </p>
            </section>

            {/* 功能卡片 */}
            <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  title: "成员管理",
                  desc: "完整记录家族成员档案，含字辈、官职、农历生卒年、古今地名等深度中文化字段",
                  color: "text-vermilion",
                },
                {
                  title: "2D 族谱图",
                  desc: "@xyflow 自动布局，金线溯源追祖先，金扇繁衍看子孙，松柏绿代际渐变",
                  color: "text-pine-green",
                },
                {
                  title: "3D 关系网",
                  desc: "三维力导向图星空漫游，自动巡游两人关系路径",
                  color: "text-indigo-blue",
                },
                {
                  title: "Living Book",
                  desc: "独创 3D 翻书交互查看成员详情，毛笔书写动效的生平阅读模式",
                  color: "text-gold",
                },
                {
                  title: "统计仪表盘",
                  desc: "人口概览、性别比例、世代趋势、年龄分布、字辈频率五大图表",
                  color: "text-bronze",
                },
                {
                  title: "家族介绍",
                  desc: "迁徙路线地图、名人堂、家训展示，完整呈现家族历史",
                  color: "text-jade",
                },
              ].map((item, i) => (
                <div
                  key={item.title}
                  className="paper-card p-6 border-greek-key animate-fade-in-up"
                  style={{ animationDelay: `${i * 80}ms` }}
                >
                  <h3
                    className={`font-serif text-xl font-semibold mb-2 ${item.color}`}
                  >
                    {item.title}
                  </h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              ))}
            </section>

            {/* 当前状态 */}
            <section className="paper-card p-6 text-center">
              <h3 className="font-serif text-xl font-semibold mb-2">
                第 1 批开发进行中
              </h3>
              <p className="text-sm text-muted-foreground">
                基础骨架：项目初始化 + 中式主题 + 明暗模式 + Supabase + 认证 + 成员/关系 CRUD + 富文本生平
              </p>
            </section>
          </div>
        </main>
        <MobileNav />
      </div>
    </div>
  );
}
