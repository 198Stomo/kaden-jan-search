家電JAN・Geminiサポート 店舗共通版
====================================

このZIPは、店舗スタッフ全員で使うための公開用プロジェクトです。まだ公開・接続はされていません。
Google AI StudioとCloudflareの初期設定を管理者が1回行う必要があります。スタッフ個人の登録は不要です。

【できること】
・JAN / 商品名 / 型番検索リンク作成
・カメラでJAN読み取り（HTTPS + カメラ権限 + 初回のライブラリ取得が必要）
・検索結果の文章からJANと色名を抽出
・端末内の商品保存と、ログイン後の店舗共通商品データ共有
・Gemini 3.8 Flashによる商品情報の分析、2商品比較、接客案内作成
・CSV / JSONバックアップ
・PWA（iPhoneホーム画面追加）

【重要な仕様・制約】
1. Gemini 3.8 Flashの無料API枠には、Google検索グラウンディングが含まれません。JANを入力しただけでWeb上の仕様を自動取得する機能ではありません。検索リンクを開き、メーカーの商品ページ・仕様表の文章をアプリに貼り付けてAI分析します。
2. 無料APIのモデル・回数制限はGoogle側で変動します。Worker側でも1日のAI上限を初期値40回に設定しています。上限はCloudflare Pagesの環境変数 DAILY_AI_LIMIT で変更できますが、Google側の上限を超えることはできません。
3. 無料Gemini APIに入力した内容はGoogleのサービス改善に利用される場合があります。公開済みの商品情報だけを使い、顧客情報・社内限定情報は入力しないでください。会社の利用許可は必ず確認してください。
4. スタッフ個人アカウントはありません。店舗共通パスコード方式です。誰が操作したかの個人別履歴は取れません。
5. 商品データは店舗共通D1に保存されます。ログイン中の全スタッフが参照・登録・削除できます。編集権限の細分化はしていません。
6. これは初期版コード一式です。実際のCloudflare/Geminiへの接続、iPhone実機カメラ確認、店舗ネットワークでの動作試験は公開後に行う必要があります。

【公開前に必要な管理者作業】
A. GitHubのリポジトリへ、このZIPを解凍した中身をアップロード。フォルダ構成（functions / migrations / public）は維持してください。
B. Cloudflare無料アカウントを作り、Workers & Pages > Create application > Pages > Connect to Git から既存リポジトリ 198Stomo/kaden-jan-search を接続。
   Framework preset: None / Build command: 空欄 / Build output directory: public
C. CloudflareのD1でデータベースを作成（例：kaden-jan-store）。D1 Consoleで migrations/0001_init.sql の内容を実行。
D. Pagesプロジェクト > Settings > Functions > D1 database bindings で Binding name を DB、作成したD1を選んで保存。
E. Pagesプロジェクト > Settings > Variables and Secrets に次を設定：
   GEMINI_API_KEY（Secret）：Google AI Studioで管理者が作成したAPIキー
   STORE_PASSCODE（Secret）：店舗内で共有する長めのパスコード
   SESSION_SECRET（Secret）：32文字以上のランダムな文字列
   DAILY_AI_LIMIT（Variable）：40（初期設定）
F. Save and Deploy / 再デプロイ。公開URLの /api/health を開き ready:true が返ることを確認。
G. アプリを開いて店舗共通パスコードでログインし、AI分析と商品共有をテスト。

【Cloudflare Pages設定】
・Root directory: / (既定)
・Build command: 空欄
・Build output directory: public
・Functionsディレクトリ: リポジトリ直下の functions
・D1 binding名: DB

【Gemini APIキー】
Google AI Studio: https://aistudio.google.com/apikey
APIキーはHTMLやGitHubへ絶対に書き込まないでください。CloudflareのSecretにだけ設定します。

【Cloudflare】
https://dash.cloudflare.com/
無料枠の内容・上限は変更される場合があります。Workers / Pages / D1 の最新料金・上限を確認してください。

【今のGitHubリポジトリ】
https://github.com/198Stomo/kaden-jan-search

【データ管理】
・商品情報は店舗共有データベースに保存されます。共有する情報は公開済み商品情報に限定してください。
・ブラウザ内のログイン状態は端末に保存されます。共有端末で使う場合は最後にログアウトしてください。
・このZIPに実際のAPIキーやパスコードは含めていません。
