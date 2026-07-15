"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Users, GitBranch, Network, FileText, Search } from "lucide-react";
import { cn } from "@/lib/utils";

const mobileNavItems = [
  { href: "/", label: "首页", icon: Home },
  { href: "/family-tree", label: "成员", icon: Users },
  { href: "/family-tree/graph", label: "族谱", icon: GitBranch },
  { href: "/search", label: "搜索", icon: Search },
  { href: "/documents", label: "文档", icon: FileText },
];

export function MobileNav() {
  const pathname = usePathname();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 flex h-16 items-center justify-around border-t border-border bg-card lg:hidden">
      {mobileNavItems.map((item) => {
        const Icon = item.icon;
        const active =
          pathname === item.href ||
          (item.href !== "/" && pathname.startsWith(item.href));
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex flex-col items-center gap-1 px-2 py-1 text-xs transition-colors",
              active
                ? "text-primary"
                : "text-muted-foreground"
            )}
          >
            <Icon className="h-5 w-5" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
