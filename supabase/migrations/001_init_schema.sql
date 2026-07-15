-- ==========================================================================
-- 族谱管理系统 — 数据库 Schema
-- 在 Supabase Dashboard → SQL Editor 中执行此文件
-- ==========================================================================

-- --------------------------------------------------------------------------
-- 0. 扩展
-- --------------------------------------------------------------------------
create extension if not exists "uuid-ossp";
create extension if not exists "pg_trgm"; -- 中文模糊搜索

-- --------------------------------------------------------------------------
-- 1. ENUM 类型
-- --------------------------------------------------------------------------
do $$ begin
  create type gender_enum as enum ('male', 'female', 'other');
exception when duplicate_object then null; end $$;

do $$ begin
  create type relation_type_enum as enum (
    'father', 'mother', 'son', 'daughter', 'spouse',
    'brother', 'sister', 'adoptive_father', 'adoptive_mother', 'adopted'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type event_type_enum as enum (
    'migration', 'establishment', 'achievement', 'disaster',
    'celebration', 'birth', 'death', 'marriage', 'other'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type doc_type_enum as enum (
    'story', 'chronicle', 'rule', 'eulogy', 'motto', 'other'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type membership_role_enum as enum ('admin', 'editor', 'viewer');
exception when duplicate_object then null; end $$;

-- --------------------------------------------------------------------------
-- 2. 表结构
-- --------------------------------------------------------------------------

-- 2.1 家族表
create table if not exists public.families (
  id                    uuid primary key default uuid_generate_v4(),
  name                  varchar(100) not null,
  surname               varchar(50)  not null,
  description           text,
  origin_place          varchar(200),
  founded_year          int,
  founded_year_display  varchar(50),
  founder_name          varchar(100),
  migration_route       jsonb default '[]'::jsonb,
  motto                 text,
  generation_chars      varchar(500),
  theme                 jsonb default '{}'::jsonb,
  created_by            uuid references auth.users(id) on delete set null,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);

-- 2.2 成员表
create table if not exists public.members (
  id                    uuid primary key default uuid_generate_v4(),
  family_id             uuid not null references public.families(id) on delete cascade,
  name                  varchar(100) not null,
  courtesy_name         varchar(100),
  generation_char       varchar(10),
  gender                gender_enum not null default 'male',
  birth_year            int,
  birth_month           int,
  birth_day             int,
  birth_year_lunar      varchar(50),
  death_year            int,
  death_month           int,
  death_day             int,
  death_year_lunar      varchar(50),
  is_alive              boolean not null default true,
  birth_place           varchar(200),
  birth_place_modern    varchar(200),
  death_place           varchar(200),
  residence             varchar(200),
  official_title        varchar(200),
  biography_rich        jsonb,
  biography_plain       text,
  generation            int,
  branch                varchar(100),
  avatar_url            text,
  is_famous             boolean not null default false,
  sort_order            int not null default 0,
  metadata              jsonb default '{}'::jsonb,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);

-- 2.3 关系表
create table if not exists public.relations (
  id                        uuid primary key default uuid_generate_v4(),
  family_id                 uuid not null references public.families(id) on delete cascade,
  from_member_id            uuid not null references public.members(id) on delete cascade,
  to_member_id              uuid not null references public.members(id) on delete cascade,
  relation_type             relation_type_enum not null,
  marriage_year             int,
  marriage_year_display     varchar(50),
  notes                     text,
  is_primary                boolean not null default true,
  created_at                timestamptz not null default now()
);

-- 2.4 家族历史事件表
create table if not exists public.family_events (
  id                    uuid primary key default uuid_generate_v4(),
  family_id             uuid not null references public.families(id) on delete cascade,
  title                 varchar(200) not null,
  description           text,
  event_year            int,
  event_year_display    varchar(50),
  event_month           int,
  event_type            event_type_enum not null default 'other',
  location              varchar(200),
  related_member_ids    uuid[] default '{}',
  image_url             text,
  sort_order            int not null default 0,
  created_at            timestamptz not null default now()
);

-- 2.5 族谱文档表
create table if not exists public.family_documents (
  id                    uuid primary key default uuid_generate_v4(),
  family_id             uuid not null references public.families(id) on delete cascade,
  title                 varchar(200) not null,
  content               text,
  doc_type              doc_type_enum not null default 'other',
  author                varchar(100),
  source                varchar(300),
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);

-- 2.6 相册表
create table if not exists public.family_albums (
  id                    uuid primary key default uuid_generate_v4(),
  family_id             uuid not null references public.families(id) on delete cascade,
  member_id             uuid references public.members(id) on delete set null,
  title                 varchar(200) not null,
  description           text,
  file_path             text not null,
  taken_year            int,
  taken_year_display    varchar(50),
  sort_order            int not null default 0,
  created_at            timestamptz not null default now()
);

-- 2.7 家族成员权限表
create table if not exists public.family_memberships (
  id                    uuid primary key default uuid_generate_v4(),
  family_id             uuid not null references public.families(id) on delete cascade,
  user_id               uuid not null references auth.users(id) on delete cascade,
  role                  membership_role_enum not null default 'admin',
  joined_at             timestamptz not null default now(),
  unique (family_id, user_id)
);

-- --------------------------------------------------------------------------
-- 3. 索引
-- --------------------------------------------------------------------------
create index if not exists idx_families_surname     on public.families(surname);
create index if not exists idx_families_created_by   on public.families(created_by);

create index if not exists idx_members_family_id       on public.members(family_id);
create index if not exists idx_members_generation      on public.members(generation);
create index if not exists idx_members_generation_char on public.members(generation_char);
create index if not exists idx_members_branch          on public.members(branch);
create index if not exists idx_members_sort_order      on public.members(sort_order);
create index if not exists idx_members_name_trgm       on public.members using gin (name gin_trgm_ops);
create index if not exists idx_members_bio_trgm        on public.members using gin (biography_plain gin_trgm_ops);

create index if not exists idx_relations_family_id      on public.relations(family_id);
create index if not exists idx_relations_from_member    on public.relations(from_member_id);
create index if not exists idx_relations_to_member      on public.relations(to_member_id);
create unique index if not exists uq_relations_pair
  on public.relations(from_member_id, to_member_id, relation_type, is_primary);

create index if not exists idx_events_family_id  on public.family_events(family_id);
create index if not exists idx_events_year        on public.family_events(event_year);

create index if not exists idx_documents_family_id on public.family_documents(family_id);

create index if not exists idx_albums_family_id  on public.family_albums(family_id);
create index if not exists idx_albums_member_id  on public.family_albums(member_id);

-- --------------------------------------------------------------------------
-- 4. updated_at 自动更新触发器
-- --------------------------------------------------------------------------
create or replace function public.handle_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_families_updated on public.families;
create trigger trg_families_updated before update on public.families
  for each row execute function public.handle_updated_at();

drop trigger if exists trg_members_updated on public.members;
create trigger trg_members_updated before update on public.members
  for each row execute function public.handle_updated_at();

drop trigger if exists trg_documents_updated on public.family_documents;
create trigger trg_documents_updated before update on public.family_documents
  for each row execute function public.handle_updated_at();

-- --------------------------------------------------------------------------
-- 5. 注册新用户时自动创建家族 + 权限（触发器）
-- --------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger as $$
declare
  new_family_id uuid;
begin
  -- 创建默认家族
  insert into public.families (name, surname, description, created_by)
  values ('我的家族', '氏', '欢迎来到族谱管理系统，请编辑家族信息', new.id)
  returning id into new_family_id;

  -- 赋予创建者 admin 权限
  insert into public.family_memberships (family_id, user_id, role)
  values (new_family_id, new.id, 'admin');

  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists trg_on_auth_user_created on auth.users;
create trigger trg_on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- --------------------------------------------------------------------------
-- 6. RLS 行级安全策略
-- --------------------------------------------------------------------------

-- 辅助函数：判断用户是否属于某家族
create or replace function public.user_belongs_to_family(fam_id uuid)
returns boolean as $$
  select exists (
    select 1 from public.family_memberships
    where family_id = fam_id and user_id = auth.uid()
  );
$$ language sql security definer stable;

-- 辅助函数：判断用户在某家族的角色
create or replace function public.user_role_in_family(fam_id uuid)
returns membership_role_enum as $$
  select role from public.family_memberships
  where family_id = fam_id and user_id = auth.uid();
$$ language sql security definer stable;

-- 6.1 families
alter table public.families enable row level security;

drop policy if exists "families_select" on public.families;
create policy "families_select" on public.families
  for select using (public.user_belongs_to_family(id));

drop policy if exists "families_insert" on public.families;
create policy "families_insert" on public.families
  for insert with check (created_by = auth.uid());

drop policy if exists "families_update" on public.families;
create policy "families_update" on public.families
  for update using (
    public.user_role_in_family(id) in ('admin', 'editor')
  );

drop policy if exists "families_delete" on public.families;
create policy "families_delete" on public.families
  for delete using (
    public.user_role_in_family(id) = 'admin'
  );

-- 6.2 members
alter table public.members enable row level security;

drop policy if exists "members_select" on public.members;
create policy "members_select" on public.members
  for select using (public.user_belongs_to_family(family_id));

drop policy if exists "members_insert" on public.members;
create policy "members_insert" on public.members
  for insert with check (
    public.user_role_in_family(family_id) in ('admin', 'editor')
  );

drop policy if exists "members_update" on public.members;
create policy "members_update" on public.members
  for update using (
    public.user_role_in_family(family_id) in ('admin', 'editor')
  );

drop policy if exists "members_delete" on public.members;
create policy "members_delete" on public.members
  for delete using (
    public.user_role_in_family(family_id) in ('admin', 'editor')
  );

-- 6.3 relations
alter table public.relations enable row level security;

drop policy if exists "relations_select" on public.relations;
create policy "relations_select" on public.relations
  for select using (public.user_belongs_to_family(family_id));

drop policy if exists "relations_all" on public.relations;
create policy "relations_all" on public.relations
  for all using (
    public.user_role_in_family(family_id) in ('admin', 'editor')
  ) with check (
    public.user_role_in_family(family_id) in ('admin', 'editor')
  );

-- 6.4 family_events
alter table public.family_events enable row level security;

drop policy if exists "events_select" on public.family_events;
create policy "events_select" on public.family_events
  for select using (public.user_belongs_to_family(family_id));

drop policy if exists "events_all" on public.family_events;
create policy "events_all" on public.family_events
  for all using (
    public.user_role_in_family(family_id) in ('admin', 'editor')
  ) with check (
    public.user_role_in_family(family_id) in ('admin', 'editor')
  );

-- 6.5 family_documents
alter table public.family_documents enable row level security;

drop policy if exists "documents_select" on public.family_documents;
create policy "documents_select" on public.family_documents
  for select using (public.user_belongs_to_family(family_id));

drop policy if exists "documents_all" on public.family_documents;
create policy "documents_all" on public.family_documents
  for all using (
    public.user_role_in_family(family_id) in ('admin', 'editor')
  ) with check (
    public.user_role_in_family(family_id) in ('admin', 'editor')
  );

-- 6.6 family_albums
alter table public.family_albums enable row level security;

drop policy if exists "albums_select" on public.family_albums;
create policy "albums_select" on public.family_albums
  for select using (public.user_belongs_to_family(family_id));

drop policy if exists "albums_all" on public.family_albums;
create policy "albums_all" on public.family_albums
  for all using (
    public.user_role_in_family(family_id) in ('admin', 'editor')
  ) with check (
    public.user_role_in_family(family_id) in ('admin', 'editor')
  );

-- 6.7 family_memberships
alter table public.family_memberships enable row level security;

drop policy if exists "memberships_select" on public.family_memberships;
create policy "memberships_select" on public.family_memberships
  for select using (
    family_id in (select id from public.families where public.user_belongs_to_family(id))
    or user_id = auth.uid()
  );

drop policy if exists "memberships_insert" on public.family_memberships;
create policy "memberships_insert" on public.family_memberships
  for insert with check (
    public.user_role_in_family(family_id) = 'admin'
  );

drop policy if exists "memberships_update" on public.family_memberships;
create policy "memberships_update" on public.family_memberships
  for update using (
    public.user_role_in_family(family_id) = 'admin'
  );

drop policy if exists "memberships_delete" on public.family_memberships;
create policy "memberships_delete" on public.family_memberships
  for delete using (
    public.user_role_in_family(family_id) = 'admin'
  );

-- --------------------------------------------------------------------------
-- 7. Realtime 配置（幂等：仅在未加入发布时添加，避免重复执行报错 42710）
-- --------------------------------------------------------------------------
do $$
declare
  tbl text;
begin
  foreach tbl in array array['members', 'relations', 'family_events', 'family_documents']
  loop
    if not exists (
      select 1
      from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = tbl
    ) then
      execute format('alter publication supabase_realtime add table public.%I', tbl);
    end if;
  end loop;
end $$;

-- --------------------------------------------------------------------------
-- 8. Storage Buckets（在 Supabase Dashboard → Storage 中手动创建以下 bucket）
-- --------------------------------------------------------------------------
-- avatars   — 公开读，登录写
-- documents — 私有
-- albums    — 公开读，登录写
-- exports   — 私有

-- 完成提示
do $$
begin
  raise notice '族谱管理系统数据库 Schema 创建完成！请前往 Storage 创建 4 个 bucket: avatars, documents, albums, exports';
end $$;
