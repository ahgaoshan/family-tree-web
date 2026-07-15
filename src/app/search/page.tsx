"use client";

import * as React from "react";
import Link from "next/link";
import { Search, Filter, X, User, MapPin, Calendar, Award } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useFamily } from "@/app/family-tree/family-context";
import { listMembers } from "@/lib/supabase/queries";
import { cn } from "@/lib/utils";
import type { Database } from "@/types/database";

type MemberRow = Database["public"]["Tables"]["members"]["Row"];

interface FilterState {
  generation: string;
  branch: string;
  generationChar: string;
  gender: string;
  isAlive: string;
}

const EMPTY_FILTER: FilterState = {
  generation: "",
  branch: "",
  generationChar: "",
  gender: "",
  isAlive: "",
};

export default function SearchPage() {
  const { family } = useFamily();

  const [allMembers, setAllMembers] = React.useState<MemberRow[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [query, setQuery] = React.useState("");
  const [filters, setFilters] = React.useState<FilterState>(EMPTY_FILTER);
  const [showFilters, setShowFilters] = React.useState(false);

  // 加载所有成员
  React.useEffect(() => {
    if (!family) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const result = await listMembers(family.id, { pageSize: 1000 });
        if (cancelled) return;
        setAllMembers(result.data);
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : "加载失败");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [family]);

  // 提取筛选项
  const generationOptions = React.useMemo(() => {
    const set = new Set<number>();
    allMembers.forEach((m) => {
      if (m.generation != null) set.add(m.generation);
    });
    return Array.from(set).sort((a, b) => a - b);
  }, [allMembers]);

  const branchOptions = React.useMemo(() => {
    const set = new Set<string>();
    allMembers.forEach((m) => {
      if (m.branch) set.add(m.branch);
    });
    return Array.from(set).sort();
  }, [allMembers]);

  const generationCharOptions = React.useMemo(() => {
    const set = new Set<string>();
    allMembers.forEach((m) => {
      if (m.generation_char) set.add(m.generation_char);
    });
    return Array.from(set).sort();
  }, [allMembers]);

  // 过滤成员
  const filteredMembers = React.useMemo(() => {
    if (!query && Object.values(filters).every((v) => !v)) {
      return allMembers;
    }

    const q = query.toLowerCase().trim();

    return allMembers.filter((m) => {
      // 文本搜索：姓名、字、字辈、官职、地点
      if (q) {
        const haystack = [
          m.name,
          m.courtesy_name ?? "",
          m.generation_char ?? "",
          m.official_title ?? "",
          m.birth_place ?? "",
          m.birth_place_modern ?? "",
          m.residence ?? "",
          m.biography_plain ?? "",
        ]
          .join(" ")
          .toLowerCase();

        if (!haystack.includes(q)) return false;
      }

      // 筛选器
      if (filters.generation && String(m.generation) !== filters.generation) return false;
      if (filters.branch && m.branch !== filters.branch) return false;
      if (filters.generationChar && m.generation_char !== filters.generationChar) return false;
      if (filters.gender && m.gender !== filters.gender) return false;
      if (filters.isAlive === "alive" && !m.is_alive) return false;
      if (filters.isAlive === "deceased" && m.is_alive) return false;

      return true;
    });
  }, [allMembers, query, filters]);

  const handleClearFilters = () => {
    setFilters(EMPTY_FILTER);
    setQuery("");
  };

  const hasActiveFilters = query || Object.values(filters).some((v) => v);

  // 高亮搜索关键词
  const highlightText = (text: string, highlight: string) => {
    if (!highlight || !text) return text;
    const regex = new RegExp(`(${highlight.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "gi");
    const parts = text.split(regex);
    return parts.map((part, i) =>
      regex.test(part) ? (
        <mark key={i} className="bg-gold/30 text-primary px-0.5 rounded">
          {part}
        </mark>
      ) : (
        part
      )
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="inline-block h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!family) {
    return (
      <div className="mx-auto max-w-2xl py-16">
        <div className="paper-card p-8 text-center space-y-4">
          <Search className="h-12 w-12 mx-auto text-muted-foreground opacity-50" />
          <h2 className="font-serif text-2xl text-primary">家族未加载</h2>
          <p className="text-muted-foreground text-sm">
            请先登录后再使用搜索功能。
          </p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-2xl py-16">
        <div className="paper-card p-8 text-center space-y-4">
          <h2 className="font-serif text-2xl text-destructive">{error}</h2>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <header>
        <h1 className="font-serif text-3xl font-bold text-primary">
          全局搜索
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          搜索成员姓名、字、字辈、官职、地点 · 支持多条件筛选
        </p>
      </header>

      {/* 搜索栏 */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            className="pl-8"
            placeholder="输入姓名、字、字辈、官职、地点..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <Button
          variant={showFilters ? "default" : "outline"}
          onClick={() => setShowFilters(!showFilters)}
        >
          <Filter className="h-4 w-4 mr-1" />
          筛选
        </Button>
        {hasActiveFilters && (
          <Button variant="ghost" onClick={handleClearFilters}>
            <X className="h-4 w-4 mr-1" />
            清除
          </Button>
        )}
      </div>

      {/* 筛选面板 */}
      {showFilters && (
        <div className="paper-card p-4 grid grid-cols-2 md:grid-cols-5 gap-3">
          <div>
            <label className="text-xs text-muted-foreground">世代</label>
            <select
              className="mt-1 w-full h-8 px-2 text-sm rounded border border-border bg-background"
              value={filters.generation}
              onChange={(e) => setFilters({ ...filters, generation: e.target.value })}
            >
              <option value="">全部</option>
              {generationOptions.map((g) => (
                <option key={g} value={String(g)}>
                  第{g}世
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs text-muted-foreground">分支</label>
            <select
              className="mt-1 w-full h-8 px-2 text-sm rounded border border-border bg-background"
              value={filters.branch}
              onChange={(e) => setFilters({ ...filters, branch: e.target.value })}
            >
              <option value="">全部</option>
              {branchOptions.map((b) => (
                <option key={b} value={b}>{b}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs text-muted-foreground">字辈</label>
            <select
              className="mt-1 w-full h-8 px-2 text-sm rounded border border-border bg-background"
              value={filters.generationChar}
              onChange={(e) => setFilters({ ...filters, generationChar: e.target.value })}
            >
              <option value="">全部</option>
              {generationCharOptions.map((c) => (
                <option key={c} value={c}>{c}字辈</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs text-muted-foreground">性别</label>
            <select
              className="mt-1 w-full h-8 px-2 text-sm rounded border border-border bg-background"
              value={filters.gender}
              onChange={(e) => setFilters({ ...filters, gender: e.target.value })}
            >
              <option value="">全部</option>
              <option value="male">男</option>
              <option value="female">女</option>
              <option value="other">其他</option>
            </select>
          </div>
          <div>
            <label className="text-xs text-muted-foreground">在世状态</label>
            <select
              className="mt-1 w-full h-8 px-2 text-sm rounded border border-border bg-background"
              value={filters.isAlive}
              onChange={(e) => setFilters({ ...filters, isAlive: e.target.value })}
            >
              <option value="">全部</option>
              <option value="alive">在世</option>
              <option value="deceased">已故</option>
            </select>
          </div>
        </div>
      )}

      {/* 结果统计 */}
      <p className="text-sm text-muted-foreground">
        找到 <span className="font-bold text-primary">{filteredMembers.length}</span> 位成员
        {hasActiveFilters && "（已筛选）"}
      </p>

      {/* 搜索结果 */}
      {filteredMembers.length === 0 ? (
        <div className="paper-card p-12 text-center text-muted-foreground">
          <Search className="h-12 w-12 mx-auto mb-3 opacity-30" />
          <p className="font-serif">
            {hasActiveFilters ? "未找到匹配的成员" : "暂无成员数据"}
          </p>
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {filteredMembers.map((m) => (
            <Link
              key={m.id}
              href={`/family-tree/${m.id}`}
              className="paper-card p-4 hover:shadow-md transition-shadow group"
            >
              <div className="flex items-start gap-3">
                {/* 头像 */}
                {m.avatar_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={m.avatar_url}
                    alt={m.name}
                    className="h-12 w-12 rounded-full object-cover border-2 border-bronze/30"
                  />
                ) : (
                  <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center font-serif text-xl text-muted-foreground border-2 border-bronze/30">
                    {m.name.charAt(0)}
                  </div>
                )}

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-serif font-bold text-base text-primary group-hover:underline">
                      {highlightText(m.name, query)}
                    </h3>
                    {m.is_famous && (
                      <Badge variant="gold" className="text-xs">名人</Badge>
                    )}
                    {m.is_alive ? (
                      <Badge variant="outline" className="text-xs text-pine-green">在世</Badge>
                    ) : (
                      <Badge variant="outline" className="text-xs">已故</Badge>
                    )}
                  </div>

                  {m.courtesy_name && (
                    <p className="text-xs text-muted-foreground mt-0.5">
                      字 {highlightText(m.courtesy_name, query)}
                    </p>
                  )}

                  <div className="flex flex-wrap gap-x-3 gap-y-1 mt-2 text-xs text-muted-foreground">
                    {m.generation && (
                      <span className="flex items-center gap-1">
                        <User className="h-3 w-3" />
                        第{m.generation}世
                        {m.generation_char && ` · ${highlightText(m.generation_char, query)}字辈`}
                      </span>
                    )}
                    {m.birth_year && (
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {m.birth_year}{m.death_year ? `–${m.death_year}` : m.is_alive ? "–至今" : ""}
                      </span>
                    )}
                    {m.birth_place && (
                      <span className="flex items-center gap-1">
                        <MapPin className="h-3 w-3" />
                        {highlightText(m.birth_place, query)}
                      </span>
                    )}
                    {m.official_title && (
                      <span className="flex items-center gap-1 text-bronze">
                        <Award className="h-3 w-3" />
                        {highlightText(m.official_title, query)}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
