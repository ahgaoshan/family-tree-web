// 族谱管理系统 — Supabase 数据库类型
// 此文件手动维护，与 supabase/migrations/001_init_schema.sql 同步
// 配置 Supabase 后可运行 `npx supabase gen types typescript` 重新生成

export type Gender = "male" | "female" | "other";

export type RelationType =
  | "father"
  | "mother"
  | "son"
  | "daughter"
  | "spouse"
  | "brother"
  | "sister"
  | "adoptive_father"
  | "adoptive_mother"
  | "adopted";

export type EventType =
  | "migration"
  | "establishment"
  | "achievement"
  | "disaster"
  | "celebration"
  | "birth"
  | "death"
  | "marriage"
  | "other";

export type DocType =
  | "story"
  | "chronicle"
  | "rule"
  | "eulogy"
  | "motto"
  | "other";

export type MembershipRole = "admin" | "editor" | "viewer";

export interface Database {
  public: {
    Tables: {
      families: {
        Row: {
          id: string;
          name: string;
          surname: string;
          description: string | null;
          origin_place: string | null;
          founded_year: number | null;
          founded_year_display: string | null;
          founder_name: string | null;
          migration_route: { place: string; year: number; lat: number; lng: number }[];
          motto: string | null;
          generation_chars: string | null;
          theme: Record<string, unknown>;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          surname: string;
          description?: string | null;
          origin_place?: string | null;
          founded_year?: number | null;
          founded_year_display?: string | null;
          founder_name?: string | null;
          migration_route?: { place: string; year: number; lat: number; lng: number }[];
          motto?: string | null;
          generation_chars?: string | null;
          theme?: Record<string, unknown>;
          created_by?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["families"]["Insert"]>;
      };
      members: {
        Row: {
          id: string;
          family_id: string;
          name: string;
          courtesy_name: string | null;
          generation_char: string | null;
          gender: Gender;
          birth_year: number | null;
          birth_month: number | null;
          birth_day: number | null;
          birth_year_lunar: string | null;
          death_year: number | null;
          death_month: number | null;
          death_day: number | null;
          death_year_lunar: string | null;
          is_alive: boolean;
          birth_place: string | null;
          birth_place_modern: string | null;
          death_place: string | null;
          residence: string | null;
          official_title: string | null;
          biography_rich: unknown[] | null;
          biography_plain: string | null;
          generation: number | null;
          branch: string | null;
          avatar_url: string | null;
          is_famous: boolean;
          sort_order: number;
          metadata: Record<string, unknown>;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          family_id: string;
          name: string;
          courtesy_name?: string | null;
          generation_char?: string | null;
          gender?: Gender;
          birth_year?: number | null;
          birth_month?: number | null;
          birth_day?: number | null;
          birth_year_lunar?: string | null;
          death_year?: number | null;
          death_month?: number | null;
          death_day?: number | null;
          death_year_lunar?: string | null;
          is_alive?: boolean;
          birth_place?: string | null;
          birth_place_modern?: string | null;
          death_place?: string | null;
          residence?: string | null;
          official_title?: string | null;
          biography_rich?: unknown[] | null;
          biography_plain?: string | null;
          generation?: number | null;
          branch?: string | null;
          avatar_url?: string | null;
          is_famous?: boolean;
          sort_order?: number;
          metadata?: Record<string, unknown>;
        };
        Update: Partial<Database["public"]["Tables"]["members"]["Insert"]>;
      };
      relations: {
        Row: {
          id: string;
          family_id: string;
          from_member_id: string;
          to_member_id: string;
          relation_type: RelationType;
          marriage_year: number | null;
          marriage_year_display: string | null;
          notes: string | null;
          is_primary: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          family_id: string;
          from_member_id: string;
          to_member_id: string;
          relation_type: RelationType;
          marriage_year?: number | null;
          marriage_year_display?: string | null;
          notes?: string | null;
          is_primary?: boolean;
        };
        Update: Partial<Database["public"]["Tables"]["relations"]["Insert"]>;
      };
      family_events: {
        Row: {
          id: string;
          family_id: string;
          title: string;
          description: string | null;
          event_year: number | null;
          event_year_display: string | null;
          event_month: number | null;
          event_type: EventType;
          location: string | null;
          related_member_ids: string[];
          image_url: string | null;
          sort_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          family_id: string;
          title: string;
          description?: string | null;
          event_year?: number | null;
          event_year_display?: string | null;
          event_month?: number | null;
          event_type?: EventType;
          location?: string | null;
          related_member_ids?: string[];
          image_url?: string | null;
          sort_order?: number;
        };
        Update: Partial<Database["public"]["Tables"]["family_events"]["Insert"]>;
      };
      family_documents: {
        Row: {
          id: string;
          family_id: string;
          title: string;
          content: string | null;
          doc_type: DocType;
          author: string | null;
          source: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          family_id: string;
          title: string;
          content?: string | null;
          doc_type?: DocType;
          author?: string | null;
          source?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["family_documents"]["Insert"]>;
      };
      family_albums: {
        Row: {
          id: string;
          family_id: string;
          member_id: string | null;
          title: string;
          description: string | null;
          file_path: string;
          taken_year: number | null;
          taken_year_display: string | null;
          sort_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          family_id: string;
          member_id?: string | null;
          title: string;
          description?: string | null;
          file_path: string;
          taken_year?: number | null;
          taken_year_display?: string | null;
          sort_order?: number;
        };
        Update: Partial<Database["public"]["Tables"]["family_albums"]["Insert"]>;
      };
      family_memberships: {
        Row: {
          id: string;
          family_id: string;
          user_id: string;
          role: MembershipRole;
          joined_at: string;
        };
        Insert: {
          id?: string;
          family_id: string;
          user_id: string;
          role?: MembershipRole;
        };
        Update: Partial<Database["public"]["Tables"]["family_memberships"]["Insert"]>;
      };
    };
    Views: Record<string, never>;
    Functions: {
      user_belongs_to_family: {
        Args: { fam_id: string };
        Returns: boolean;
      };
      user_role_in_family: {
        Args: { fam_id: string };
        Returns: MembershipRole;
      };
    };
    Enums: {
      gender_enum: Gender;
      relation_type_enum: RelationType;
      event_type_enum: EventType;
      doc_type_enum: DocType;
      membership_role_enum: MembershipRole;
    };
  };
}

export type Tables<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Row"];
