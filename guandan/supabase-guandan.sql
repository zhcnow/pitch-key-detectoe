-- 掼蛋好友局：玩家人数统计和今日战绩榜（Supabase）
-- 用法：Supabase 项目 → SQL Editor → New query → 整段粘贴 → Run。可以重复运行。
-- 表名都以 gd_ 开头，和唱歌网站的表放在同一个项目里互不影响。
-- 网页只用公开的 anon key：只能往 gd_events 里加一行，不能读、改、删任何一行；
-- 首页的数字和战绩榜只能通过下面的 gd_summary() 拿到汇总，看不到单条记录。

create table if not exists public.gd_events (
  id    bigint generated always as identity primary key,
  at    timestamptz not null default now(),
  ev    text not null check (ev in ('visit', 'round', 'result')),
  cid   text not null check (char_length(cid) between 4 and 16),  -- 每台手机随机生成的匿名编号
  name  text check (name is null or char_length(name) <= 8),      -- 只有玩家勾选上榜时才有
  won   boolean,
  lead  smallint check (lead is null or lead between -13 and 13)
);
create index if not exists gd_events_at_idx on public.gd_events (at);
create index if not exists gd_events_ev_at_idx on public.gd_events (ev, at);

alter table public.gd_events enable row level security;
drop policy if exists gd_events_insert_anon on public.gd_events;
create policy gd_events_insert_anon on public.gd_events
  for insert to anon
  with check (ev <> 'result' or name is not null);
-- 不建 select / update / delete 规则：anon key 读不到也改不了任何一行。
revoke select, update, delete on public.gd_events from anon, authenticated;
grant insert on public.gd_events to anon;

-- 首页用的汇总：玩过的人数、累计人次、今天在玩的人数、今日战绩榜前10（按北京时间算“今天”）
create or replace function public.gd_summary()
returns json
language sql
stable
security definer
set search_path = public
as $$
  with today as (
    select (date_trunc('day', now() at time zone 'Asia/Shanghai') at time zone 'Asia/Shanghai') as t0
  )
  select json_build_object(
    'players', (select count(distinct cid) from gd_events where ev = 'round'),
    'plays',   (select count(*) from gd_events where ev = 'round'),
    'today',   (select count(distinct cid) from gd_events, today where ev = 'round' and at >= today.t0),
    'top', coalesce((
      select json_agg(x) from (
        select name,
               count(*) filter (where won) as wins,
               coalesce(max(lead) filter (where won), 0) as best
        from gd_events, today
        where ev = 'result' and name is not null and at >= today.t0
        group by name
        having count(*) filter (where won) > 0
        order by wins desc, best desc
        limit 10
      ) x
    ), '[]'::json)
  );
$$;
revoke all on function public.gd_summary() from public;
grant execute on function public.gd_summary() to anon, authenticated;
