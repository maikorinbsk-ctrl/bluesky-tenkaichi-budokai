# ブルスカ天下一武道会 — 続きから公開する手順

この手順は、すでに作成してあるGitHubリポジトリとSupabaseプロジェクトを使います。アカウント作成やプロジェクト作成をやり直す必要はありません。

## 先に手元に用意するもの
- GitHub：`maikorinbsk-ctrl` のリポジトリ `bluesky-tenkaichi-budokai`
- Supabase：プロジェクト `bluesky-tenkaichi`（東京リージョン）
- 前回メモした Supabase Project URL と `sb_publishable_` 公開キー

Project URLは前回確認した `https://rxkrjxgxmbssguqosxxo.supabase.co` です。公開キーは自分のメモからコピーしてください。チャットには送らないでください。

---

## 手順1：Supabaseにデータベース設定を入れる
1. Supabaseにログインし、`bluesky-tenkaichi` プロジェクトを開きます。
2. 左側メニューの **SQL Editor** を開きます。
3. **New query** を押します。
4. このZIP内の `supabase/schema.sql` をメモ帳などで開き、中身を最初から最後までコピーします。
5. SQL Editorの入力欄に貼り付けます。
6. **Run** を押します。
7. エラーが出ず、成功表示になったことを確認します。

このSQLは、参加者・対戦・大会テーブルと、画像保存用の `participant-images` バケットを準備します。既存テーブルがある場合も列を追加するようにしています。

## 手順2：Bluesky検索・登録APIをSupabaseに作る
1. Supabaseプロジェクトの左メニューで **Edge Functions** を開きます。
2. **Deploy a new function**（または新しいFunctionを作成するボタン）を押します。
3. Function名を `budokai-api` にします。
4. エディターが表示されたら、ZIP内の `supabase/functions/budokai-api/index.ts` の中身を全部コピーして貼り付けます。
5. **Deploy** を押します。
6. `budokai-api` が一覧に表示され、デプロイ済みになったことを確認します。

Supabase Edge Functionsにはプロジェクトの `SUPABASE_URL` と `SUPABASE_SERVICE_ROLE_KEY` がサーバー環境変数として提供されます。サービスロールキーをブラウザー側のファイルに書く必要はありません。もしダッシュボードがFunction Secretsの設定を求める場合でも、`service_role`/`sb_secret_` をGitHubやチャットに貼らないでください。

## 手順3：GitHubに画面ファイルを入れる
1. GitHubで `https://github.com/maikorinbsk-ctrl/bluesky-tenkaichi-budokai` を開きます。
2. リポジトリのトップ画面で **Add file** → **Upload files** を押します。
3. ZIPを解凍したフォルダー `bluesky-tenkaichi` の中にある `index.html`、`style.css`、`app.js`、`config.js.example` をアップロード欄へ入れます。
4. `supabase` フォルダーはSupabaseに登録するための控えです。GitHubに置いても構いませんが、Web画面に必要なのは上の4ファイルです。
5. 下の **Commit changes** を押します。

## 手順4：config.jsを作る（ここが接続の要）
1. パソコンで、アップロードした `config.js.example` を開きます。
2. ファイル名を **config.js** にして別名保存します（`.txt` が末尾に付かないようにします）。
3. `SUPABASE_ANON_KEY` の右側の文字を、前回メモした `sb_publishable_` で始まる公開キーに置き換えます。
4. Project URLはすでに前回の値を入れてあります。
5. GitHubリポジトリの **Add file** → **Upload files** から `config.js` を追加し、**Commit changes** を押します。

**絶対に入れないキー：** `sb_secret_`、`service_role`。公開キー以外は入力しないでください。

## 手順5：GitHub Pagesを有効にする
1. GitHubリポジトリで **Settings** を開きます。
2. 左メニューの **Pages** を開きます。
3. Build and deployment の Sourceを **Deploy from a branch** にします。
4. Branchを **main**、フォルダーを **/(root)** にして **Save** を押します。
5. 画面に表示される公開URLを開きます。URLは通常 `https://maikorinbsk-ctrl.github.io/bluesky-tenkaichi-budokai/` です。

## 手順6：公開ページで確認
1. ページを開き、画面上部が **Supabase接続済み** になるか確認します。
2. **選手登録・一覧** → **ハッシュタグを検索** を押します。
3. Blueskyの検索結果が表示されたら、登録したい投稿の **この投稿を選手登録** を押します。
4. 登録済み選手が一覧に出て、8ステータスが表示されることを確認します。
5. 2人登録後、1対1バトルで「対戦開始」→「次の攻防へ」を繰り返します。
6. 4人登録後、タッグバトルも確認します。
7. トーナメントを開催し、履歴タブに記録が残るか確認します。

## 動作に関する注意
- ハッシュタグ検索はBluesky公開検索APIの検索結果に依存し、過去の全投稿やすべての投稿を網羅する保証はありません。
- 選手画像はSupabase Storageへのコピーを試みます。Bluesky側の画像URLや一時的な取得制限によってコピーに失敗した場合、元の画像URLを表示します。
- 1対1の同じ日の同じ2人の対戦は、選手の並べ方を逆にしても同じ結果になる固定シードです。翌日になると結果が変わる可能性があります。
- タッグは2人分の各ステータスを合計し、ランダムに選ばれた1項目だけ、そのチームの合計値を2倍にします。
- この版を一般公開する前に、APIの連続呼び出し制限や不正登録への対策を追加で確認してください。テスト中はURLを広く告知しないでください。

## もし途中で止まったら
止まった画面のスクリーンショットを送ってください。どの手順で止まったかをこちらで確認し、その画面から一つずつ案内します。最初からやり直す必要はありません。
