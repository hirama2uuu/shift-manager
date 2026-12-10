-- ① shift_recruitments に部署またぎ設定を追加
-- 既存募集は許可、新規募集は不許可
ALTER TABLE shift_recruitments
ADD COLUMN allow_cross_department BOOLEAN NOT NULL DEFAULT TRUE;

ALTER TABLE shift_recruitments
ALTER COLUMN allow_cross_department SET DEFAULT FALSE;


-- ② members に編集リンクの認証情報を追加
ALTER TABLE members
ADD COLUMN edit_token_hash TEXT UNIQUE;


-- ③ 未登録者への同僚希望を保存するテーブルを追加
CREATE TABLE pending_preferred_coworkers(
    wish_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    member_id INT NOT NULL,
    recruitment_id INT NOT NULL,
    entered_name VARCHAR(100) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),

    FOREIGN KEY(member_id, recruitment_id)
        REFERENCES members(member_id, recruitment_id),

    CHECK (LENGTH(TRIM(entered_name)) > 0)
);
ALTER TABLE public.pending_preferred_coworkers
ENABLE ROW LEVEL SECURITY;