# Shiftly フロントエンド（デモ）

既存 `shift-manager` リポジトリの `frontend/` だけで起動する React + TypeScript + Vite アプリです。Tailwind CSS と Lucide React を使用しています。

## 起動

```bash
cd frontend
npm ci
npm run dev
```

表示された `http://localhost:5173/` を開いてください。型チェックは `npm run typecheck`、本番ビルドは `npm run build` です。

管理者のGoogleログインを試す場合は、`.env.example` を `.env.local` にコピーし、`VITE_SUPABASE_URL` と `VITE_SUPABASE_PUBLISHABLE_KEY` にSupabaseの公開用設定を入力してください。Supabase AuthのRedirect URLsに `http://localhost:5173/admin` を登録し、`http://localhost:5173/` から「管理者ログイン」を開きます。`127.0.0.1` で開く場合は、そのURLもRedirect URLsに追加してください。Google Client Secretやservice_roleキーを `VITE_` 変数に入れないでください。

## 画面

| URL                                       | 内容                                                               |
| ----------------------------------------- | ------------------------------------------------------------------ |
| `/`                                       | トップページ                                                       |
| `/recruitments`                           | デモ募集一覧                                                       |
| `/recruitments/:id/availability`          | 共有リンクからの初回提出。名前・部署・時間・同僚希望を入力         |
| `/recruitments/:id/availability?edit=...` | Mock編集リンクから自分の提出内容を変更                             |
| `/recruitments/:id/published`             | 公開シフト、部署別・メンバー別の閲覧                               |
| `/admin`                                  | 募集一覧、削除、共同管理者のデモ管理                               |
| `/admin/recruitments/new`                 | 募集の新規作成                                                     |
| `/admin/recruitments/:id/edit`            | 募集編集。時間枠の刻み幅は固定                                     |
| `/admin/members`                          | メンバー登録・編集・削除、検索と部署絞り込み                       |
| `/admin/shifts`                           | 必要人数設定、Mock自動生成、プレビュー、手動配置、警告、保存、公開 |

## データと実装の境界

- `src/types.ts` に既存画面・Mockの型とサービスインターフェース、`src/apiTypes.ts` に用途別の読み取りDTO候補・APIエラー・書き込みDTO候補を分けています。DTOはSpring Bootとの契約確定時に調整してください。
- `src/services/index.ts` がサービス入口です。`readService` に公開・参加者・管理者・シフトの用途別取得メソッドを用意しました。募集一覧画面は `getPublicRecruitments()` を使用し、トップと募集一覧では全件スナップショットを読みません。他画面は移行途中で `getSnapshot()` を使います。未実装のREST APIへ自動的には切り替わりません。
- `AppContext` は読み込み・保存中、取得失敗、再取得の状態を持ちます。保存成功後の再取得失敗は保存失敗と区別します。Mockの二重送信は共通の保存ロックで防ぎます。実API接続時には画面別の取得・競合制御を段階的に追加してください。
- `src/services/mockShiftService.ts` はブラウザの `localStorage` に保存するMock実装です。初回に `src/mock/seed.ts` のサンプルを読み込みます。複数ブラウザ間の同期はありません。
- 管理画面入口ではSupabase AuthのGoogleログイン・セッション復元・ログアウトを扱います。管理画面の募集データと共同管理者の操作は引き続きMockです。Googleログインは募集単位の管理権限を証明しません。Spring Bootの保護APIへJWTを送る処理と、`recruitment_admins` による認可は未接続です。共同管理者の文字列IDも表示用の仮値です。
- 管理者ダッシュボードの「参加リンク」から募集ごとのURLを共有できます。参加者の初回提出で `GENERAL` の新規メンバーを作成し、管理者のメンバー一覧にも反映します。同姓同名でも別のIDで登録し、名前の一致で既存データを開きません。
- Mockの再編集には、初回提出後に発行されるランダムな編集用リンクが必要です。Mockは平文トークンをブラウザの `localStorage` に保存します。これは本番の認証・権限管理ではありません。実DBには `members.edit_token_hash` が追加済みです。本番はSpring Bootでトークンを発行・ハッシュ照合・再発行し、平文ハッシュや管理者権限を公開DTOに含めないでください。
- Mock自動生成は希望時間を優先し、リーダー数と必要人数を埋める簡易方式です。同僚希望や高度な公平性の最適化は行いません。希望外の手動配置は警告して許容します。
- 管理者のシフト画面では `preferred_coworkers` を有向の希望関係として表示します。相互希望は両方向の登録がある場合だけ判定します。公開シフトには表示しません。
- 勤務希望画面では未登録の相手を名前で入力できます。Mockでは `preferredCoworkerNames` にID付きの未解決希望として保存し、管理者が対象メンバーを確認して手動で紐付けます。同姓同名でも名前だけで自動紐付けしません。実DBには `pending_preferred_coworkers` が追加済みで、列名は `entered_name` です。本番では管理者権限で対象IDを確認し、通常の `preferred_coworkers` へ移すAPIが必要です。
- 募集作成時の部署別「必要人数の初期値」は、生成する `work_slots.required_members` に設定します。既存枠で編集済みの人数は維持します。募集編集時の初期値変更は扱いません。
- `allowCrossDepartment` は画面・旧Mockのプロパティです。実DBには `shift_recruitments.allow_cross_department` が追加済みです。新規募集は「許可しない」、値がない旧localStorageデータは従来互換のため「許可する」と扱います。画面では作成後の変更を禁止しています。REST境界で両者を変換してください。
- **Spring Boot側でも必ず部署またぎ制限を検証してください。** 配置作成・移動・一括保存・自動生成の各処理で `members.department_id` と `work_slots.department_id` を比較し、禁止募集の他部署配置を拒否します。フロントエンドの制限だけでは不十分です。
- Mockでは二重配置の警告を実演できます。ただし既存SQLの `assignments` は `UNIQUE(member_id,time_slot_id)` を持つため、実DBへはそのまま保存できません。Spring Boot側では競合を返す、または保存前に修正する設計が必要です。
- 募集の削除や部署の削除は、関連するMockデータも削除します。部署の削除で所属メンバーが失われる場合は確認画面を表示します。
- 日時は日本時間（Asia/Tokyo）を想定しています。

## Spring Bootへ段階的に接続する手順

- **Lv.0**: Spring Bootの募集GETのパス・DTOを決め、`src/apiTypes.ts` の `PublicRecruitmentSummary`（または管理者用募集DTO）に対応させます。`src/services/index.ts` の該当する読み取りメソッドだけREST実装に向け、他はMockのままにします。`/recruitments` は用途別取得を使う最初の画面です。実APIが存在するまでRESTへ自動切替しません。
- **Lv.1**: 募集作成、勤務希望提出、手動配置、公開の書き込みを順にREST化します。Spring Boot側で募集状態・締切・配置制約を再検証し、関連行をトランザクションで保存します。画面は保存中・失敗・再取得失敗を区別して表示します。
- **Lv.2**: 募集・メンバーの詳細管理、編集リンク、生成プレビュー、同僚希望を接続します。既存のUI操作を維持し、DB行と画面型の変換はサービス境界で行います。
- **Lv.3**: Supabase AuthのGoogleログイン、共同管理者、募集単位の認可、改訂番号による競合検出を導入します。フロントエンドの画面ガードは補助であり、Spring Boot側でJWTと `recruitment_admins` を必ず検証します。

REST応答に `members.edit_token_hash` を含めないでください。Mockの編集トークン付きURLとブラウザ保存はデモ専用です。実装時はSpring Bootでリンクを照合し、その後の資格情報の保持・URLからの除去・再発行手順を定めてください。`src/apiTypes.ts` は候補型であり、HTTPパス、認証方式、競合用の `revision` は未確定です。

## Spring Boot REST API候補

これはフロントエンドの操作から逆算した候補です。最終仕様はバックエンド実装側で決めてください。管理者用APIはSupabase AuthのGoogleログインで得たアクセストークンをSpring Bootで検証する想定です。

| 操作                       | 候補エンドポイント                                                            | リクエスト                                                | レスポンス                                   |
| -------------------------- | ----------------------------------------------------------------------------- | --------------------------------------------------------- | -------------------------------------------- |
| 管理者の募集一覧           | `GET /api/admin/recruitments`                                                 | なし                                                      | `RecruitmentSummary[]`                       |
| 募集詳細                   | `GET /api/admin/recruitments/{id}`                                            | なし                                                      | `RecruitmentDetail`                          |
| 募集作成                   | `POST /api/admin/recruitments`                                                | `RecruitmentInput`                                        | `RecruitmentDetail`                          |
| 募集編集                   | `PUT /api/admin/recruitments/{id}`                                            | `RecruitmentInput`                                        | `RecruitmentDetail`                          |
| 募集削除                   | `DELETE /api/admin/recruitments/{id}`                                         | なし                                                      | `204 No Content`                             |
| 共同管理者一覧・追加・削除 | `GET/POST /api/admin/recruitments/{id}/admins`, `DELETE /.../admins/{userId}` | `AdminInviteRequest`                                      | `AdminDisplay[]`                             |
| メンバー一覧・登録         | `GET/POST /api/admin/recruitments/{id}/members`                               | `MemberInput`                                             | `Member[]` / `Member`                        |
| メンバー編集・削除         | `PUT/DELETE /api/admin/members/{memberId}`                                    | `MemberInput`                                             | `Member` / `204`                             |
| シフト作成用データ         | `GET /api/admin/recruitments/{id}/schedule`                                   | なし                                                      | `ScheduleDetail`                             |
| 同僚希望の管理者向け取得   | `GET /api/admin/recruitments/{id}/preferred-coworkers`（または上記に含める）  | なし                                                      | `PreferredCoworker[]`                        |
| 未登録者への希望の紐付け | `POST /api/admin/recruitments/{id}/pending-coworker-wishes/{wishId}/resolve` | `{ target_member_id: number }` | `PreferredCoworker` |
| 必要人数更新               | `PUT /api/admin/work-slots/{workSlotId}`                                      | `RequirementUpdate`                                       | `WorkSlot`                                   |
| 自動生成プレビュー         | `POST /api/admin/recruitments/{id}/generate-preview`                          | `GenerateOptions?`                                        | `GenerateResult`                             |
| 配置保存                   | `PUT /api/admin/recruitments/{id}/assignments`                                | `Assignment[]`                                            | `Assignment[]`                               |
| シフト公開                 | `POST /api/admin/recruitments/{id}/publish`                                   | なし                                                      | `ShiftRecruitment`                           |
| 公開募集一覧・詳細         | `GET /api/public/recruitments`, `GET /api/public/recruitments/{id}`           | なし                                                      | `RecruitmentSummary[]` / `RecruitmentDetail` |
| 勤務希望の初回提出         | `POST /api/public/recruitments/{id}/submissions`                              | `ParticipantSubmissionInput`（編集トークンなし）          | `ParticipantSubmissionResult`                |
| 本人の希望取得・再編集     | `GET/PUT /api/public/recruitments/{id}/submissions/me`                        | 安全な編集資格情報、変更時は `ParticipantSubmissionInput` | `ParticipantSubmission`                      |
| 公開シフト閲覧             | `GET /api/public/recruitments/{id}/published-shifts`                          | `dayId?`, `departmentId?`, `memberId?`                    | `PublishedShiftDetail`                       |

### DTOの形（提案）

```ts
type RecruitmentDetail = {
  recruitment: ShiftRecruitment;
  days: EventDay[];
  departments: Department[];
  admins: AdminDisplay[];
};
type RecruitmentSummary = ShiftRecruitment & {
  first_day: string | null;
  day_count: number;
  member_count: number;
  admin_count?: number;
};
type ScheduleDetail = {
  recruitment: ShiftRecruitment;
  days: EventDay[];
  departments: Department[];
  members: Member[];
  time_slots: TimeSlot[];
  work_slots: WorkSlot[];
  availabilities: Availability[];
  assignments: Assignment[];
  preferred_coworkers: PreferredCoworker[];
};
type AdminInviteRequest = { user_id: string }; // Supabase Auth UUID
type GenerateOptions = { preserve_manual_assignments?: boolean };
type PublishedShiftDetail = {
  recruitment: ShiftRecruitment;
  days: EventDay[];
  departments: Department[];
  members: Member[];
  time_slots: TimeSlot[];
  work_slots: WorkSlot[];
  assignments: Assignment[];
};
```

`RecruitmentInput`, `ParticipantSubmissionInput`, `ParticipantSubmission`, `ParticipantSubmissionResult`, `RequirementUpdate`, `AssignmentUpdate`, `GenerateResult` とDB行型は `src/types.ts` を参照してください。編集資格情報の送受信方法はSpring Boot側で決めてください。時間枠の刻み幅は作成後の更新をAPIでも拒否し、必要リーダー数は必要人数以下にしてください。

既存SQL参照ファイルには指定された10テーブルのほか `users` も記載されています。また `shift_recruitments` の2つの `CHECK` 句間のカンマが欠けているように見えます。SQLファイルは変更していません。実際にデプロイ済みのDB定義は、Spring Boot接続前に確認してください。
