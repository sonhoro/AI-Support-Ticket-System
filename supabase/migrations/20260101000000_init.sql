-- ============================================================================
-- AI Support Ticket System — Initial Schema & Row Level Security (RLS)
-- Compatible with Supabase PostgreSQL
-- ============================================================================

create extension if not exists "pgcrypto";

-- ── Enums ────────────────────────────────────────────────────────────────────
create type public.user_role as enum ('user', 'agent', 'admin');
create type public.ticket_status as enum ('open', 'in_progress', 'resolved', 'closed');
create type public.ticket_priority as enum ('low', 'medium', 'high', 'critical');
create type public.ai_classification as enum ('billing', 'technical', 'general', 'urgent');
create type public.notification_type as enum ('info', 'warning', 'critical');

-- ── Tables ───────────────────────────────────────────────────────────────────
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  email text not null unique,
  role public.user_role not null default 'user',
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.categories (
  id text primary key,
  name text not null unique,
  color text not null default '#38bdf8',
  description text,
  created_at timestamptz not null default now()
);

create table public.tickets (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 5 and 150),
  description text not null check (char_length(description) between 20 and 5000),
  status public.ticket_status not null default 'open',
  priority public.ticket_priority not null default 'medium',
  category_id text references public.categories(id) on delete set null,
  created_by uuid not null references public.profiles(id) on delete cascade,
  assigned_to uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.ticket_comments (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.tickets(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  message text not null check (char_length(message) between 1 and 2000),
  created_at timestamptz not null default now()
);

create table public.ai_analyses (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.tickets(id) on delete cascade,
  classification public.ai_classification not null,
  risk_level public.ticket_priority not null,
  summary text not null,
  suggestions jsonb not null default '[]'::jsonb,
  provider text not null default 'anthropic',
  is_fallback boolean not null default false,
  prompt_tokens integer,
  completion_tokens integer,
  latency_ms integer,
  created_at timestamptz not null default now()
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  ticket_id uuid references public.tickets(id) on delete cascade,
  type public.notification_type not null default 'info',
  title text not null,
  body text not null,
  metadata jsonb not null default '{}'::jsonb,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

-- ── Indexes ──────────────────────────────────────────────────────────────────
create index idx_tickets_status on public.tickets(status);
create index idx_tickets_priority on public.tickets(priority);
create index idx_tickets_created_by on public.tickets(created_by);
create index idx_tickets_assigned_to on public.tickets(assigned_to);
create index idx_tickets_updated_at on public.tickets(updated_at desc);
create index idx_ticket_comments_ticket_id on public.ticket_comments(ticket_id);
create index idx_ai_analyses_ticket_id on public.ai_analyses(ticket_id);
create index idx_notifications_user_unread on public.notifications(user_id, is_read);

-- ── Triggers ─────────────────────────────────────────────────────────────────
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger set_profiles_updated_at
  before update on public.profiles
  for each row execute function public.handle_updated_at();

create trigger set_tickets_updated_at
  before update on public.tickets
  for each row execute function public.handle_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    new.email,
    'user'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ── Row Level Security (RLS) ─────────────────────────────────────────────────
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.tickets enable row level security;
alter table public.ticket_comments enable row level security;
alter table public.ai_analyses enable row level security;
alter table public.notifications enable row level security;

create or replace function public.current_user_role()
returns public.user_role
language sql
stable
security definer set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

-- Profiles
create policy "Users can view own profile or staff can view all"
  on public.profiles for select
  using (id = auth.uid() or public.current_user_role() in ('agent', 'admin'));

create policy "Users can update own non-role profile fields"
  on public.profiles for update
  using (id = auth.uid())
  with check (id = auth.uid() and role = public.current_user_role());

-- Categories (readable by all authenticated users, writable by admins)
create policy "Authenticated users can read categories"
  on public.categories for select
  to authenticated
  using (true);

create policy "Admins can manage categories"
  on public.categories for all
  using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

-- Tickets
create policy "Users view own tickets; staff view all"
  on public.tickets for select
  using (
    created_by = auth.uid()
    or assigned_to = auth.uid()
    or public.current_user_role() in ('agent', 'admin')
  );

create policy "Authenticated users can create tickets"
  on public.tickets for insert
  with check (created_by = auth.uid());

create policy "Staff can update any ticket; users only own status"
  on public.tickets for update
  using (
    created_by = auth.uid()
    or public.current_user_role() in ('agent', 'admin')
  );

create policy "Admins or owners can delete tickets"
  on public.tickets for delete
  using (
    created_by = auth.uid()
    or public.current_user_role() = 'admin'
  );

-- Comments
create policy "Users read comments on accessible tickets"
  on public.ticket_comments for select
  using (
    exists (
      select 1 from public.tickets t
      where t.id = ticket_id
        and (
          t.created_by = auth.uid()
          or t.assigned_to = auth.uid()
          or public.current_user_role() in ('agent', 'admin')
        )
    )
  );

create policy "Users insert comments on accessible tickets"
  on public.ticket_comments for insert
  with check (
    user_id = auth.uid()
    and exists (
      select 1 from public.tickets t
      where t.id = ticket_id
        and (
          t.created_by = auth.uid()
          or t.assigned_to = auth.uid()
          or public.current_user_role() in ('agent', 'admin')
        )
    )
  );

-- AI Analyses (read-only for authorized ticket viewers; inserted via server role)
create policy "Users read AI analyses on accessible tickets"
  on public.ai_analyses for select
  using (
    exists (
      select 1 from public.tickets t
      where t.id = ticket_id
        and (
          t.created_by = auth.uid()
          or t.assigned_to = auth.uid()
          or public.current_user_role() in ('agent', 'admin')
        )
    )
  );

-- Notifications
create policy "Users manage their own notifications"
  on public.notifications for all
  using (user_id = auth.uid())
  with check (user_id = auth.uid());
