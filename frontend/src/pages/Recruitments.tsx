import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CalendarDays, Clock3, UsersRound } from "lucide-react";
import { Badge, Card, Empty } from "../components/UI";
import { readService } from "../services";
import type { PublicRecruitmentSummary } from "../apiTypes";
import { formatDate, formatDateTime } from "../utils";

export function Recruitments() {
  const [recruitments, setRecruitments] = useState<PublicRecruitmentSummary[] | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    void readService.getPublicRecruitments()
      .then((items) => {
        if (active) {
          setRecruitments(items);
          setError("");
        }
      })
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : "募集を取得できませんでした。");
      });
    return () => { active = false; };
  }, [attempt]);
  return (
    <div className="page-container narrow">
      <div className="page-heading">
        <div>
          <h1>募集一覧</h1>
        </div>
      </div>
      <div className="recruitment-grid">
        {error && (
          <div className="warning-strip" role="alert">
            <span>{error}</span>
            <button type="button" onClick={() => setAttempt((value) => value + 1)}>再試行</button>
          </div>
        )}
        {!recruitments && !error ? (
          <div role="status">読み込み中…</div>
        ) : recruitments?.length ? (
          recruitments.map((r) => (
              <Card className="recruitment-card" key={r.recruitment_id}>
                <div className="flex-between">
                  <Badge status={r.status} />
                  <span className="muted small">
                    #{String(r.recruitment_id).padStart(3, "0")}
                  </span>
                </div>
                <h2>{r.name}</h2>
                <p>{r.description || "イベントのシフト募集です。"}</p>
                <div className="recruitment-meta">
                  <span>
                    <CalendarDays size={16} />
                        {r.first_day
                          ? `${formatDate(r.first_day)}${r.day_count > 1 ? ` ほか${r.day_count - 1}日` : ""}`
                      : "開催日未設定"}
                  </span>
                  <span>
                    <Clock3 size={16} />
                    締切 {formatDateTime(r.deadline)}
                  </span>
                  <span>
                    <UsersRound size={16} />
                        {r.member_count}人が参加
                  </span>
                </div>
                <div className="card-actions">
                  {r.status === "OPEN" && (
                    <Link
                      className="btn btn-primary"
                      to={`/recruitments/${r.recruitment_id}/availability`}
                    >
                      募集詳細を見る <ArrowRight size={16} />
                    </Link>
                  )}
                  {r.status === "PUBLISHED" && (
                    <span className="muted">公開シフトAPIは未接続です</span>
                  )}
                  {r.status === "CLOSED" && (
                    <span className="muted">募集は締め切られました</span>
                  )}
                </div>
              </Card>
          ))
        ) : !error ? (
          <Empty icon={<CalendarDays />} title="募集はまだありません" />
        ) : null}
      </div>
    </div>
  );
}
