# 社長カルテ Light V3 リリース手順

公開スイッチは `V3_ENABLED=1`。オフの場合は現行トップと旧受検のまま。旧データ、Partnersの専用URLと案内、既存の途中保存・通知・リマインダーは変更しない。

## Preview の準備

1. `codex/shacho-karte-v3-preview` を既存VercelプロジェクトのPreviewへデプロイする。Production Branchは `main` のまま。PreviewはDeployment Protectionで運営者に限定する。
2. Preview用Supabaseに [追加Migration](../supabase/add_v3_production.sql) を適用する。新規テーブル・関数だけを追加する。PreviewとProductionは別Supabaseプロジェクトを推奨。同一プロジェクトなら `environment` で分離するが、旧APIも共有DBを参照することに注意し、Previewで実顧客の受検・通知を実行しない。
3. 以下を各環境のEnvironment Variablesに設定する。Previewは対象ブランチに限定してもよい。Productionの `V3_ENABLED` は承認前に設定しない。

| 変数 | 設定 |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` | 対象Supabaseの接続先と公開キー。既存機能側でも使用する |
| `SUPABASE_SERVICE_ROLE_KEY` | 対象Supabaseのサーバーキー。既存設定が正しければ流用。クライアント用接頭辞禁止 |
| `OPENAI_API_KEY` | 発行済みの有効なキーをサーバー環境変数に設定。新規発行は不要 |
| `V3_AI_MODEL` / `V3_AI_EXTERNAL_ALLOWED` | `gpt-6.2-sol` / `1` |
| `V3_KNOWLEDGE_GZIP_BASE64` | 構造化実学の専用シークレット。原本・構造化ファイルをGitに追加しない |
| `V3_IP_HASH_SECRET` / `V3_ADMIN_TOKEN` | それぞれ独立した32文字以上のランダム値。環境ごとに分ける |
| `V3_DAILY_LIMIT` / `V3_IP_DAILY_LIMIT` | 任意。既定は全体Preview 5・Production 30、IPとブラウザは各3件/UTC日。課金確認のPreviewは両方を `1` に設定推奨 |
| `V3_ENABLED` | 準備済みPreviewに `1`。Productionは最終承認後に `1` |

実学シークレットは、原本と構造化済みデータを保持している承認済みPCで `node scripts/pack-v3-knowledge.cjs` を実行して作る。出力先は `.v3-private/vercel-v3-knowledge.txt`。内容をVercelの上記変数へ設定し、Git・チャット・コマンドログへ貼り付けない。原文抜粋は含まず、29件の構造化フィールドを保つ。不足・不正なファイルではAPI送信前に停止する。設定変更後はPreviewを再デプロイする。Node.js runtime、関数120秒、OpenAI通信90秒。Vercel側の実行上限が120秒以上であることを確認する。

## Preview の確認

- 仮想の会社情報・回答1件で受検し、結果、PDF、再読み込みを確認。成功時のみ結果を保存し、同一ブラウザと同一回答の再送・再閲覧は課金しない。通信が不確かな場合も自動再試行しない。
- 別ブラウザでは結果IDが分かっても閲覧できないこと、無認証と異なる環境の管理データが返らないことを確認する。90日のブラウザCookieを消した場合は同じブラウザでも再閲覧できない。
- 面談はResultの申込ボタンから連絡先を保存し、既存eeasyへ進む。連絡先と診断は `/admin/v3` から管理用トークンで確認できる。予約メールのアドレスと照合する。保存は予約確定ではない。予約メールはeeasyの既存設定、旧サービスのメールは従来どおり。
- 旧Result、Partners、旧管理データは読み取り確認。Previewで実際の外部予約や通知を発生させない。
- OpenAIの組織・プロジェクト側のデータ管理と、DBの保持・削除方針を運用担当が確認し、公開中のプライバシーポリシー・利用規約に反映する。

## 公開・切り戻し

事業責任者の承認後、ProductionのDBに追加Migrationを適用し、Production用変数を設定して `main` へマージ・デプロイする。公開直前に前のProduction deploymentを記録する。切り戻しはVercelで旧Production deploymentをPromote/Rollbackするか、`V3_ENABLED` を外して再デプロイ。V3テーブルを削除せず、新旧の受検記録を保持する。
