"use client";

import Link from "next/link";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { Search, Menu } from "lucide-react";
import { Button } from "@/components/ui/button";

export function Header() {
  return (
    <header className="flex h-14 md:h-16 items-center justify-between border-b border-border bg-card/50 px-3 md:px-4 backdrop-blur-sm sticky top-0 z-30">
      <div className="flex items-center gap-2 md:gap-3">
        <Button
          variant="ghost"
          size="icon"
          className="lg:hidden"
          aria-label="菜单"
        >
          <Menu className="h-5 w-5" />
        </Button>
        <h2 className="font-serif text-base md:text-lg font-semibold truncate">
          家族族谱管理系统
        </h2>
      </div>
      <div className="flex items-center gap-1 md:gap-2">
        <Button asChild variant="ghost" size="icon" aria-label="搜索">
          <Link href="/search">
            <Search className="h-5 w-5" />
          </Link>
        </Button>
        <ThemeToggle />
      </div>
    </header>
  );
}
