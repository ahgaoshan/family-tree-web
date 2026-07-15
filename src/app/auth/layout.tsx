/**
 * 认证模块共享布局 — 水墨山水风格
 */
export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="relative min-h-screen overflow-hidden bg-ink dark:bg-ink-dark">
      {/* 水墨山水背景 */}
      <div className="absolute inset-0">
        <svg
          className="absolute bottom-0 left-0 w-full h-2/3 opacity-30"
          viewBox="0 0 1200 600"
          preserveAspectRatio="xMidYMax slice"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* 远山 */}
          <path
            d="M0,400 Q150,300 300,350 T600,320 T900,360 T1200,330 L1200,600 L0,600 Z"
            fill="rgba(245,240,232,0.15)"
          />
          {/* 中山 */}
          <path
            d="M0,480 Q200,380 400,430 T800,410 T1200,440 L1200,600 L0,600 Z"
            fill="rgba(245,240,232,0.2)"
          />
          {/* 近山 */}
          <path
            d="M0,550 Q250,470 500,500 T1000,490 T1200,510 L1200,600 L0,600 Z"
            fill="rgba(245,240,232,0.25)"
          />
        </svg>

        {/* 水墨晕染光效 */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[600px] h-[600px] rounded-full bg-rice-paper/5 blur-3xl" />
        <div className="absolute top-1/3 right-1/4 w-[400px] h-[400px] rounded-full bg-vermilion/5 blur-3xl" />
      </div>

      {/* 装饰文字 */}
      <div className="absolute top-8 left-8 z-10 select-none">
        <h1 className="font-serif text-3xl font-bold text-rice-paper/90">
          族谱管理系统
        </h1>
        <p className="font-brush text-xl text-rice-paper/60 mt-1">
          承前启后 继往开来
        </p>
      </div>

      {/* 内容区 */}
      <div className="relative z-20 flex min-h-screen items-center justify-center p-4">
        {children}
      </div>
    </div>
  );
}
