"use client";

import * as React from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { Button } from "@/components/ui/button";
import { RelationList } from "@/components/member/RelationList";
import { BiographySection } from "@/components/member/BiographySection";
import { BookPage3D } from "@/components/living-book/BookPage3D";
import { BookPageCard } from "@/components/living-book/BookPageCard";
import { useFamily } from "@/app/family-tree/family-context";
import { getMember, listMembers } from "@/lib/supabase/queries";
import type { Database } from "@/types/database";

type MemberRow = Database["public"]["Tables"]["members"]["Row"];

export default function MemberDetailPage() {
  const params = useParams<{ memberId: string }>();
  const router = useRouter();
  const { family, role, refresh } = useFamily();

  const [member, setMember] = React.useState<MemberRow | null>(null);
  const [familyMembers, setFamilyMembers] = React.useState<MemberRow[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const canEdit = role === "admin" || role === "editor";

  React.useEffect(() => {
    if (!family || !params?.memberId) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const [m, list] = await Promise.all([
          getMember(params.memberId),
          listMembers(family.id, { pageSize: 500 }),
        ]);
        if (cancelled) return;
        if (!m) {
          setError("成员不存在或无权访问");
          return;
        }
        setMember(m);
        setFamilyMembers(list.data);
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
  }, [family, params?.memberId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="text-center space-y-3">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          <p className="text-sm text-muted-foreground font-serif">
            正在加载成员档案...
          </p>
        </div>
      </div>
    );
  }

  if (!family) {
    return (
      <div className="mx-auto max-w-2xl py-16">
        <div className="paper-card p-8 text-center space-y-4">
          <h2 className="font-serif text-2xl text-primary">家族未加载</h2>
          <p className="text-muted-foreground text-sm">
            {process.env.NEXT_PUBLIC_SUPABASE_URL?.includes("your-project") ||
            !process.env.NEXT_PUBLIC_SUPABASE_URL
              ? "Supabase 尚未配置。请在 .env.local 中填写凭据并执行 SQL migration 后访问此页面。"
              : "请先登录后再访问成员详情。"}
          </p>
          <Button asChild>
            <Link href="/auth/login">前往登录</Link>
          </Button>
        </div>
      </div>
    );
  }

  if (error || !member) {
    return (
      <div className="mx-auto max-w-2xl py-16">
        <div className="paper-card p-8 text-center space-y-4">
          <h2 className="font-serif text-2xl text-destructive">
            {error || "成员不存在"}
          </h2>
          <Button asChild variant="outline">
            <Link href="/family-tree">返回成员列表</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* 返回按钮 */}
      <Button
        variant="ghost"
        size="sm"
        onClick={() => router.back()}
        className="text-muted-foreground"
      >
        <ArrowLeft className="h-4 w-4 mr-1" />
        返回
      </Button>

      {/* Living Book 3D 翻书（PC 端）/ 卡片（移动端） */}
      <section className="py-4">
        {/* PC 端：3D 翻书 */}
        <div className="hidden md:block">
          <BookPage3D member={member} />
        </div>
        {/* 移动端：全屏卡片 */}
        <div className="md:hidden">
          <BookPageCard member={member} />
        </div>
      </section>

      {/* 富文本生平编辑/阅读 */}
      <BiographySection
        member={member}
        canEdit={canEdit}
        onChanged={refresh}
      />

      {/* 关系列表 */}
      <section className="paper-card p-6">
        <RelationList
          member={member}
          familyId={family!.id}
          familyMembers={familyMembers}
          canEdit={canEdit}
          onChanged={refresh}
        />
      </section>
    </div>
  );
}
