"use client";

import * as React from "react";
import { useRouter } from "next/navigation";

import { Sidebar } from "@/components/layout/Sidebar";
import { Header } from "@/components/layout/Header";
import { MobileNav } from "@/components/layout/MobileNav";
import { createClient } from "@/lib/supabase/client";
import {
  getCurrentFamily,
  getCurrentUserRole,
} from "@/lib/supabase/queries";
import type { Database } from "@/types/database";

type FamilyRow = Database["public"]["Tables"]["families"]["Row"];

interface FamilyContextValue {
  family: FamilyRow | null;
  role: "admin" | "editor" | "viewer" | null;
  loading: boolean;
  refresh: () => Promise<void>;
}

const FamilyContext = React.createContext<FamilyContextValue>({
  family: null,
  role: null,
  loading: true,
  refresh: async () => {},
});

export function useFamily() {
  return React.useContext(FamilyContext);
}

export default function FamilyTreeLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [family, setFamily] = React.useState<FamilyRow | null>(null);
  const [role, setRole] = React.useState<
    "admin" | "editor" | "viewer" | null
  >(null);
  const [loading, setLoading] = React.useState(true);

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      // 检测 Supabase 是否已配置
      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
      if (!supabaseUrl || supabaseUrl.includes("your-project")) {
        // 未配置 Supabase，开发模式降级：允许访问，但不加载家族数据
        setFamily(null);
        setRole(null);
        return;
      }
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        router.replace(
          `/auth/login?redirect=${encodeURIComponent(
            typeof window !== "undefined" ? window.location.pathname : "/family-tree"
          )}`
        );
        return;
      }
      const fam = await getCurrentFamily();
      setFamily(fam);
      if (fam) {
        const r = await getCurrentUserRole(fam.id);
        setRole(r);
      }
    } catch (e) {
      console.error("加载家族信息失败", e);
    } finally {
      setLoading(false);
    }
  }, [router]);

  React.useEffect(() => {
    load();
  }, [load]);

  return (
    <FamilyContext.Provider
      value={{ family, role, loading, refresh: load }}
    >
      <div className="flex min-h-screen">
        <Sidebar />
        <div className="flex flex-1 flex-col">
          <Header />
          <main className="flex-1 p-4 md:p-6 pb-20 lg:pb-6">
            {loading ? (
              <div className="flex items-center justify-center py-24">
                <div className="text-center space-y-3">
                  <div className="inline-block h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                  <p className="text-sm text-muted-foreground font-serif">
                    正在加载家族信息...
                  </p>
                </div>
              </div>
            ) : (
              children
            )}
          </main>
          <MobileNav />
        </div>
      </div>
    </FamilyContext.Provider>
  );
}
