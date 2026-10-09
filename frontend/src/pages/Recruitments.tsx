import { Link } from "react-router-dom";
import { ArrowRight, CalendarDays, Clock3, UsersRound } from "lucide-react";
import { useApp } from "../AppContext";
import { Badge, Card, Empty } from "../components/UI";
import { formatDate, formatDateTime } from "../utils";

export function Recruitments() {
  const { data } = useApp();
  if (!data) return null;
  return (
    <div className="page-container narrow">
      <div className="page-heading">
        <div>
          <div className="section-kicker">FOR PARTICIPANTS</div>
          <h1>参加できる募集</h1>
          <p>募集を選んで勤務希望を提出しましょう。ログインは不要です。</p>
        </div>
      </div>
      <div className="recruitment-grid">
        {data.recruitments.length ? (
          data.recruitments.map((r) => {
            const days = data.days.filter(
              (d) => d.recruitment_id === r.recruitment_id,
            );
            const count = data.members.filter(
              (m) => m.recruitment_id === r.recruitment_id,
            ).length;
            return (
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
                    {days.length
                      ? `${formatDate(days[0].date)}${days.length > 1 ? ` ほか${days.length - 1}日` : ""}`
                      : "開催日未設定"}
                  </span>
                  <span>
                    <Clock3 size={16} />
                    締切 {formatDateTime(r.deadline)}
                  </span>
                  <span>
                    <UsersRound size={16} />
                    {count}人が参加
                  </span>
                </div>
                <div className="card-actions">
                  {r.status === "OPEN" && (
                    <Link
                      className="btn btn-primary"
                      to={`/recruitments/${r.recruitment_id}/availability`}
                    >
                      勤務希望を提出 <ArrowRight size={16} />
                    </Link>
                  )}
                  {r.status === "PUBLISHED" && (
                    <Link
                      className="btn btn-primary"
                      to={`/recruitments/${r.recruitment_id}/published`}
                    >
                      公開シフトを見る <ArrowRight size={16} />
                    </Link>
                  )}
                  {r.status === "CLOSED" && (
                    <span className="muted">募集は締め切られました</span>
                  )}
                </div>
              </Card>
            );
          })
        ) : (
          <Empty icon={<CalendarDays />} title="募集はまだありません" />
        )}
      </div>
    </div>
  );
}
