"use client";

import * as React from "react";
import { Filter, Search, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import type { MemberListFilters } from "@/lib/supabase/queries";

interface MemberSearchProps {
  filters: MemberListFilters;
  branches: string[];
  generationChars: string[];
  onSearch: (filters: MemberListFilters) => void;
  onReset?: () => void;
}

export function MemberSearch({
  filters,
  branches,
  generationChars,
  onSearch,
  onReset,
}: MemberSearchProps) {
  const [showAdvanced, setShowAdvanced] = React.useState(false);
  const [local, setLocal] = React.useState<MemberListFilters>(filters);

  React.useEffect(() => {
    setLocal(filters);
  }, [filters]);

  const update = <K extends keyof MemberListFilters>(
    key: K,
    value: MemberListFilters[K]
  ) => {
    const next = { ...local, [key]: value };
    setLocal(next);
    onSearch(next);
  };

  const handleReset = () => {
    const empty: MemberListFilters = {};
    setLocal(empty);
    onSearch(empty);
    onReset?.();
  };

  const hasActiveFilters =
    local.generation != null ||
    local.generationChar ||
    local.branch ||
    local.gender ||
    local.isAlive != null ||
    local.isFamous != null;

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="搜索姓名、字、官职、地名..."
            value={local.search ?? ""}
            onChange={(e) => update("search", e.target.value || undefined)}
            className="pl-9"
          />
        </div>
        <Button
          type="button"
          variant={showAdvanced ? "default" : "outline"}
          onClick={() => setShowAdvanced(!showAdvanced)}
        >
          <Filter className="h-4 w-4 mr-1" />
          筛选
          {hasActiveFilters && (
            <span className="ml-1 inline-flex h-2 w-2 rounded-full bg-primary-foreground" />
          )}
        </Button>
        {hasActiveFilters && (
          <Button type="button" variant="ghost" onClick={handleReset}>
            <X className="h-4 w-4" />
          </Button>
        )}
      </div>

      {showAdvanced && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 p-4 border border-border rounded-md bg-card/50">
          <div className="space-y-2">
            <Label className="text-xs">字辈</Label>
            <Select
              value={local.generationChar ?? "__all__"}
              onValueChange={(v) =>
                update("generationChar", v === "__all__" ? null : v)
              }
            >
              <SelectTrigger className="h-9">
                <SelectValue placeholder="全部" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__all__">全部字辈</SelectItem>
                {generationChars.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}字辈
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label className="text-xs">分支</Label>
            <Select
              value={local.branch ?? "__all__"}
              onValueChange={(v) =>
                update("branch", v === "__all__" ? null : v)
              }
            >
              <SelectTrigger className="h-9">
                <SelectValue placeholder="全部" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__all__">全部分支</SelectItem>
                {branches.map((b) => (
                  <SelectItem key={b} value={b}>
                    {b}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label className="text-xs">性别</Label>
            <Select
              value={local.gender ?? "__all__"}
              onValueChange={(v) =>
                update("gender", v === "__all__" ? null : (v as "male" | "female" | "other"))
              }
            >
              <SelectTrigger className="h-9">
                <SelectValue placeholder="全部" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__all__">全部</SelectItem>
                <SelectItem value="male">男</SelectItem>
                <SelectItem value="female">女</SelectItem>
                <SelectItem value="other">其他</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label className="text-xs">状态</Label>
            <Select
              value={
                local.isAlive == null
                  ? "__all__"
                  : local.isAlive
                  ? "alive"
                  : "deceased"
              }
              onValueChange={(v) =>
                update(
                  "isAlive",
                  v === "__all__" ? null : v === "alive"
                )
              }
            >
              <SelectTrigger className="h-9">
                <SelectValue placeholder="全部" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__all__">全部</SelectItem>
                <SelectItem value="alive">在世</SelectItem>
                <SelectItem value="deceased">已故</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center gap-2 sm:col-span-2 lg:col-span-4">
            <Switch
              id="is_famous"
              checked={local.isFamous === true}
              onCheckedChange={(v) => update("isFamous", v || null)}
            />
            <Label htmlFor="is_famous" className="text-sm cursor-pointer">
              仅看家族名人
            </Label>
          </div>
        </div>
      )}
    </div>
  );
}
