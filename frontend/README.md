# Shiftly フロントエンド（デモ）

既存 `shift-manager` リポジトリの `frontend/` だけで起動する React + TypeScript + Vite アプリです。Tailwind CSS と Lucide React を使用しています。

## 起動

```bash
cd frontend
npm install
npm run dev
```

表示された `http://localhost:5173/` を開いてください。型チェックは `npm run typecheck`、本番ビルドは `npm run build` です。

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

- `src/types.ts` に、既存の `supabase/create_tables.sql` にある列名に対応した行型、画面入力型、サービスインターフェースを定義しています。
- `src/services/index.ts` が画面側のサービス入口です。Spring Boot APIの実装時はここをRESTアダプターへ差し替えます。
- `src/services/mockShiftService.ts` はブラウザの `localStorage` に保存するMock実装です。初回に `src/mock/seed.ts` のサンプルを読み込みます。複数ブラウザ間の同期はありません。
- デモ管理者は固定の表示状態で、Googleログインと権限確認はありません。共同管理者の文字列IDも表示用の仮値です。実DBの `recruitment_admins.user_id` にはSupabase AuthのUUIDを使ってください。
- 管理者ダッシュボードの「参加リンク」から募集ごとのURLを共有できます。参加者の初回提出で `GENERAL` の新規メンバーを作成し、管理者のメンバー一覧にも反映します。同姓同名でも別のIDで登録し、名前の一致で既存データを開きません。
- Mockの再編集には、初回提出後に発行されるランダムな編集用リンクが必要です。対応情報はDB列を増やさずブラウザの `localStorage` に置いています。これは本番の認証・権限管理ではありません。Spring Boot側で期限付き・募集限定の安全な識別情報を発行・検証してください。
- Mock自動生成は希望時間を優先し、リーダー数と必要人数を埋める簡易方式です。同僚希望や高度な公平性の最適化は行いません。希望外の手動配置は警告して許容します。
- Mockでは二重配置の警告を実演できます。ただし既存SQLの `assignments` は `UNIQUE(member_id,time_slot_id)` を持つため、実DBへはそのまま保存できません。Spring Boot側では競合を返す、または保存前に修正する設計が必要です。
- 募集の削除や部署の削除は、関連するMockデータも削除します。部署の削除で所属メンバーが失われる場合は確認画面を表示します。
- 日時は日本時間（Asia/Tokyo）を想定しています。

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
