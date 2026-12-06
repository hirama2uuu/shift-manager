# シフト管理

イベントスタッフの勤務希望を集め、必要人数とリーダー数を見ながらシフトを組む Web アプリです。参加者の提出から、管理画面での自動生成・手動調整、公開シフトの確認までを試せます。

## フロントエンドのデモ

```sh
cd frontend
npm ci
npm run dev
```

`http://localhost:5173/` で開きます。サンプルは架空のイベント・参加者です。デモには認証がなく、入力はブラウザに保存されるため、実名や本物の勤務予定は入力しないでください。静的配信には `npm run build` で生成する `frontend/dist/` を使います。画面ごとの URL と実装の詳細は [フロントエンド README](frontend/README.md) を参照してください。

## バックエンドの開発

Spring Boot 側は Java 17 を使用し、PostgreSQL で募集の一覧・詳細を取得します。フロントエンドのデモはブラウザ内のモックを使用します。

起動時は `SUPABASE_DB_URL`（JDBC URL）、`SUPABASE_DB_USERNAME`、`SUPABASE_DB_PASSWORD`、`SUPABASE_AUTH_ISSUER_URI`（末尾が `/auth/v1` の URL）を環境変数で設定し、`backend/` で `./gradlew bootRun` を実行します。実際の接続情報は Git に含めないでください。

`./gradlew test` には募集を書き込む結合テストがあるため、破棄可能な PostgreSQL を使ってください。ローカルの PostgreSQL では、テスト用の `auth` スキーマと `auth.users (id uuid PRIMARY KEY)` テーブルを作成してから [初期スキーマ](supabase/create_tables.sql) を適用します。

既存の開発DBで `allow_cross_department` 列がまだない場合は、`ALTER TABLE shift_recruitments ADD COLUMN IF NOT EXISTS allow_cross_department BOOLEAN NOT NULL DEFAULT FALSE;` を適用します。

このバックエンドは開発中です。実データを扱う環境に出す前に、管理者の認可と Supabase の行レベルセキュリティ・DB権限を設定してください。
