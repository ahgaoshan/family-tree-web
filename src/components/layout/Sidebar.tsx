"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  Users,
  GitBranch,
  BarChart3,
  Clock,
  Network,
  BookOpen,
  Map,
  FileText,
  Settings,
} from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/", label: "首页", icon: Home },
  { href: "/family-tree", label: "成员管理", icon: Users },
  { href: "/family-tree/graph", label: "族谱图", icon: GitBranch },
  { href: "/family-tree/graph-3d", label: "3D 关系网", icon: Network },
  { href: "/family-tree/statistics", label: "统计仪表盘", icon: BarChart3 },
  { href: "/family-tree/timeline", label: "历史时间轴", icon: Clock },
  { href: "/intro", label: "家族介绍", icon: Map },
  { href: "/documents", label: "族谱文档", icon: FileText },
  { href: "/settings", label: "家族设置", icon: Settings },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="hidden lg:flex w-60 flex-col border-r border-border bg-card/50 backdrop-blur-sm">
      <div className="flex h-16 items-center justify-center border-b border-border">
        <h1 className="font-serif text-xl font-bold text-primary">
          族谱管理
        </h1>
      </div>
      <nav className="flex-1 space-y-1 p-3">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active =
            pathname === item.href ||
            (item.href !== "/" && pathname.startsWith(item.href));
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors",
                active
                  ? "bg-primary text-primary-foreground"
                  : "text-foreground/70 hover:bg-accent hover:text-accent-foreground"
              )}
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
      <div className="border-t border-border p-3 text-center text-xs text-muted-foreground">
        <p className="font-brush text-sm">承前启后 继往开来</p>
      </div>
    </aside>
  );
}
