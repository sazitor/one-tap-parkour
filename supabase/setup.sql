-- ワンタップ・パルクール オンラインランキング
-- Supabaseの「SQL Editor」に全部貼って1回実行します（もう一度実行しても記録は消えません）。
-- 表は直接さわれないようにし、下の3つの関数だけを公開します。

create schema if not exists game;            -- 公開されない場所
revoke all on schema game from public, anon, authenticated;

create table if not exists game.scores(
  id bigint generated always as identity primary key,
  board text not null, device uuid not null, name text not null,
  score int not null, detail text not null default '',
  hidden boolean not null default false,     -- trueにするとランキングに出ない
  created_at timestamptz not null default now(),
  unique(board, device));
create index if not exists scores_rank on game.scores(board, score desc, created_at) where not hidden;

create table if not exists game.runs(
  id uuid primary key default gen_random_uuid(),
  board text not null, device uuid not null, ip text not null,
  started_at timestamptz not null default now(), used boolean not null default false);
create index if not exists runs_ip on game.runs(ip, started_at);
create index if not exists runs_dev on game.runs(device, started_at);

-- 遊び方ごとの上限。ありえない点数と、早すぎるゴールを断ります。
create table if not exists game.boards(board text primary key, endless boolean not null, max_score int not null, min_sec int not null);
-- 名前の意味：曲(0,1)・a=スワイプあり・e=エンドレス・h=ハード（点数1.5倍）・k=PC
insert into game.boards
  select o.s || a.v || e.v || h.v || k.v, e.v = 'e',
         case when e.v = 'e' then 0 else (o.m * case when h.v = 'h' then 1.5 else 1 end)::int end,
         case when e.v = 'e' then 3 else o.sec end
  from (values('0', 8000, 28), ('1', 21000, 55)) o(s, m, sec), (values(''), ('a')) a(v), (values(''), ('e')) e(v), (values(''), ('h')) h(v), (values(''), ('k')) k(v)
on conflict(board) do update set endless=excluded.endless,max_score=excluded.max_score,min_sec=excluded.min_sec;

-- 名前に使えない言葉。足したい時は insert into game.ng values('言葉'); を実行します。
create table if not exists game.ng(word text primary key);
insert into game.ng values ('死ね'),('しね'),('氏ね'),('殺す'),('ころす'),('きちがい'),('キチガイ'),('ガイジ'),('レイプ'),('セックス'),('ちんこ'),('チンコ'),('ちんぽ'),('まんこ'),('マンコ'),('うんこ'),('ウンコ'),('fuck'),('shit'),('sex'),('nigg'),('bitch'),('rape'),('運営'),('公式'),('http'),('www')
on conflict do nothing;

create table if not exists game.salt(id int primary key default 1 check(id=1), v text not null default gen_random_uuid()::text);
insert into game.salt default values on conflict do nothing;
revoke all on all tables in schema game from public, anon, authenticated;
alter table game.scores enable row level security;
alter table game.runs enable row level security;
alter table game.boards enable row level security;
alter table game.ng enable row level security;
alter table game.salt enable row level security;

-- 走り始めの受付。同じ人が短い時間に大量に送るのを防ぎます。
create or replace function public.pk_start(p_board text, p_device uuid) returns uuid
language plpgsql volatile security definer set search_path = '' as $$
declare v_ip text; v_id uuid;
begin
  if p_device is null or not exists(select 1 from game.boards b where b.board = p_board) then raise exception 'bad_request'; end if;
  -- 接続元はそのまま残さず、元に戻せない形にして1日で消します
  v_ip := coalesce(split_part(coalesce(nullif(current_setting('request.headers', true), '')::json->>'x-forwarded-for', ''), ',', 1), '');
  v_ip := encode(sha256(convert_to(v_ip || (select s.v from game.salt s), 'UTF8')), 'hex');
  delete from game.runs r where r.started_at < now() - interval '1 day';
  if (select count(*) from game.runs r where r.device = p_device and r.started_at > now() - interval '1 minute') >= 20
     or (select count(*) from game.runs r where r.ip = v_ip and r.started_at > now() - interval '1 minute') >= 120 then raise exception 'too_many'; end if;
  insert into game.runs(board, device, ip) values(p_board, p_device, v_ip) returning id into v_id;
  return v_id;
end $$;

-- 記録の送信。1回の走りにつき1回だけ、時間と点数の上限を確かめてから保存します。
create or replace function public.pk_submit(p_run uuid, p_device uuid, p_name text, p_score int, p_dist int, p_rank text) returns json
language plpgsql volatile security definer set search_path = '' as $$
declare r game.runs; b game.boards; v_sec numeric; v_name text; v_low text; v_detail text; v_best int; v_hid boolean;
begin
  v_name := left(btrim(regexp_replace(normalize(coalesce(p_name, ''), NFKC), '[[:cntrl:]\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]', '', 'g')), 8);
  if v_name = '' then return json_build_object('error', 'name'); end if;
  v_low := regexp_replace(lower(v_name), '[[:space:][:punct:]]', '', 'g');
  if exists(select 1 from game.ng n where position(lower(n.word) in v_low) > 0) then return json_build_object('error', 'name'); end if;

  update game.runs x set used = true where x.id = p_run and x.device = p_device and not x.used returning * into r;
  if r.id is null then return json_build_object('error', 'run'); end if;
  select * into b from game.boards x where x.board = r.board;
  v_sec := extract(epoch from now() - r.started_at) + 6;      -- 通信の遅れの分だけ余裕を見る
  if p_score is null or p_score < 1 or v_sec < b.min_sec then return json_build_object('error', 'score'); end if;
  if b.endless then
    if p_dist is null or p_dist < 0 or p_score > (3000 + 1100 * v_sec) * (case when position('h' in r.board) > 0 then 1.5 else 1 end) or p_dist > 60 + 20 * v_sec then return json_build_object('error', 'score'); end if;
    v_detail := p_dist || ' m';
  else
    if p_score > b.max_score or p_rank is null or p_rank not in ('SS','S','A','B','C') then return json_build_object('error', 'score'); end if;
    v_detail := p_rank;
  end if;

  insert into game.scores as s(board, device, name, score, detail) values(r.board, p_device, v_name, p_score, v_detail)
  on conflict(board, device) do update set name = excluded.name,
    created_at = case when excluded.score > s.score then now() else s.created_at end,
    detail = case when excluded.score > s.score then excluded.detail else s.detail end,
    score = greatest(s.score, excluded.score);
  select s.score, s.hidden into v_best, v_hid from game.scores s where s.board = r.board and s.device = p_device;
  return json_build_object('best', v_best, 'place', (select count(*) + 1 from game.scores s where s.board = r.board and not s.hidden and s.score > v_best));
end $$;

-- ランキングの表示。端末の番号は返しません。
create or replace function public.pk_top(p_board text, p_device uuid) returns json
language sql stable security definer set search_path = '' as $$
  with me as (select s.name, s.score, s.detail from game.scores s where s.board = p_board and s.device = p_device and not s.hidden)
  select json_build_object(
    'top', coalesce((select json_agg(json_build_object('n', t.name, 's', t.score, 'x', t.detail, 'me', t.mine)) from
      (select s.name, s.score, s.detail, s.device is not distinct from p_device as mine from game.scores s where s.board = p_board and not s.hidden order by s.score desc, s.created_at limit 10) t), '[]'::json),
    'me', (select json_build_object('n', me.name, 's', me.score, 'x', me.detail, 'p', (select count(*) + 1 from game.scores s where s.board = p_board and not s.hidden and s.score > me.score)) from me),
    'total', (select count(*) from game.scores s where s.board = p_board and not s.hidden));
$$;

revoke all on function public.pk_start(text, uuid) from public, anon, authenticated;
revoke all on function public.pk_submit(uuid, uuid, text, int, int, text) from public, anon, authenticated;
revoke all on function public.pk_top(text, uuid) from public, anon, authenticated;
grant execute on function public.pk_start(text, uuid) to anon;
grant execute on function public.pk_submit(uuid, uuid, text, int, int, text) to anon;
grant execute on function public.pk_top(text, uuid) to anon;
