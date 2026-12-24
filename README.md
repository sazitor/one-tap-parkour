# ワンタップ・パルクール

曲に合わせて、タップ・スワイプ・長押しで屋上を駆け抜けるスマホ向け3Dリズムアクションです。

## 設定とモード

- **タイミング調整**：音と輪がずれて感じる時に、手動か自動測定で合わせます（端末ごとに保存）
- **フィーバー中の画面演出**：ON / OFF を切り替えられます。プレイ中は左上に状態が出ます
- **ハード**：スコア1.5倍。BADでもライフが減り、回復には2回続けてノーミスのフィーバーが必要です
- **PC**：キー操作は判定が少し厳しく、ランキングもスマホと別です

## 公開のしかた

### 1. ランキング用のデータベース（Supabase）
設定済みです（プロジェクト名 `one-tap-parkour`、東京）。作り直す時は、新しいプロジェクトの SQL Editor で `supabase/setup.sql` を実行し、プロジェクトのURLと Publishable key（`sb_publishable_` で始まる）を `config.js` に入れます。

`sb_secret_` で始まる鍵は管理者用です。`config.js` にもGitHubにも、絶対に入れないでください。

### 2. ゲームのページ（GitHub Pages）
1. 公開（Public）リポジトリを作り、このフォルダの中身を全部入れる
2. Settings → Pages で Branch を `main`、フォルダを `/ (root)` にして保存
3. 数分後に `https://sazitor.github.io/one-tap-parkour/` で遊べる

## ランキングの管理（SQL Editorで実行）

```sql
-- 上位を見る
select id, board, name, score, detail, created_at from game.scores where not hidden order by board, score desc limit 100;
-- 不適切な名前や不正な記録を隠す（番号は上の一覧の id）
update game.scores set hidden = true where id = 123;
-- 使えない言葉を足す
insert into game.ng values ('言葉');
```

`board` は、曲（0＝朝の屋上、1＝ノリノリ）、`a`＝スワイプあり、`e`＝エンドレス、`h`＝ハード、`k`＝PCの組み合わせです。

## 不正対策でできること、できないこと

記録は1回の走りにつき1回だけ受け付け、経過時間に対してありえない点数や距離を断ります。スコアは端末側で計算しているので、詳しい人の不正を完全には防げません。見つけたら上の方法で隠せます。

## 使用素材
three.js（MIT）、体の形は MakeHuman のベースメッシュ（CC0）、フォントは Noto Sans JP（OFL）
