import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock3,
  MoreHorizontal,
  Plus,
  Trash2,
  UserPlus,
  UsersRound,
} from "lucide-react";
import { useApp } from "../AppContext";
import { shiftService } from "../services";
import { Badge, Button, Card, Empty, Input } from "../components/UI";
import { formatDate, formatDateTime } from "../utils";

export function Dashboard() {
  const { data, run } = useApp();
  const navigate = useNavigate();
  const [adminInputs, setAdminInputs] = useState<Record<number, string>>({});
  const [expanded, setExpanded] = useState<number | null>(null);
  if (!data) return null;
  const active = data.recruitments.filter((r) => r.status === "OPEN").length;
  const published = data.recruitments.filter(
    (r) => r.status === "PUBLISHED",
  ).length;
  const memberCount = data.members.length;
  return (
    <div className="page-container">
      <div className="page-heading with-action">
        <div>
          <div className="section-kicker">OVERVIEW</div>
          <h1>ダッシュボード</h1>
          <p>おかえりなさい。募集とシフトの状況を確認しましょう。</p>
        </div>
        <Link to="/admin/recruitments/new" className="btn btn-primary">
          <Plus size={18} />
          新しい募集
        </Link>
      </div>
      <div className="stat-grid">
        <Card className="stat-card">
          <div className="stat-icon violet">
            <CalendarDays size={21} />
          </div>
          <div>
            <span>管理中の募集</span>
            <strong>
              {data.recruitments.length}
              <small>件</small>
            </strong>
          </div>
        </Card>
        <Card className="stat-card">
          <div className="stat-icon blue">
            <Clock3 size={21} />
          </div>
          <div>
            <span>募集中</span>
            <strong>
              {active}
              <small>件</small>
            </strong>
          </div>
        </Card>
        <Card className="stat-card">
          <div className="stat-icon green">
            <CheckCircle2 size={21} />
          </div>
          <div>
            <span>公開済み</span>
            <strong>
              {published}
              <small>件</small>
            </strong>
          </div>
        </Card>
        <Card className="stat-card">
          <div className="stat-icon amber">
            <UsersRound size={21} />
          </div>
          <div>
            <span>登録メンバー</span>
            <strong>
              {memberCount}
              <small>人</small>
            </strong>
          </div>
        </Card>
      </div>
      <div className="section-row">
        <div>
          <h2>管理している募集</h2>
          <p>募集内容や共同管理者を編集できます。</p>
        </div>
        <span className="muted small">全 {data.recruitments.length} 件</span>
      </div>
      <div className="dashboard-list">
        {data.recruitments.length ? (
          data.recruitments.map((r) => {
            const days = data.days.filter(
              (d) => d.recruitment_id === r.recruitment_id,
            );
            const admins = data.admins.filter(
              (a) => a.recruitment_id === r.recruitment_id,
            );
            return (
              <Card className="dashboard-card" key={r.recruitment_id}>
                <div className="dashboard-card-main">
                  <div className="dashboard-card-icon">
                    <CalendarDays size={23} />
                  </div>
                  <div className="dashboard-card-body">
                    <div className="dashboard-card-title">
                      <h3>{r.name}</h3>
                      <Badge status={r.status} />
                    </div>
                    <p>{r.description || "説明はありません"}</p>
                    <div className="dash-meta">
                      <span>
                        <CalendarDays size={15} />
                        {days.length
                          ? `${formatDate(days[0].date)}${days.length > 1 ? ` ほか${days.length - 1}日` : ""}`
                          : "開催日未設定"}
                      </span>
                      <span>
                        <Clock3 size={15} />
                        締切 {formatDateTime(r.deadline)}
                      </span>
                      <span>
                        <UsersRound size={15} />
                        {
                          data.members.filter(
                            (m) => m.recruitment_id === r.recruitment_id,
                          ).length
                        }
                        人
                      </span>
                    </div>
                  </div>
                  <button
                    className="icon-button"
                    aria-label="共同管理者を表示"
                    onClick={() =>
                      setExpanded(
                        expanded === r.recruitment_id ? null : r.recruitment_id,
                      )
                    }
                  >
                    <MoreHorizontal size={20} />
                  </button>
                </div>
                <div className="dashboard-card-footer">
                  <div className="admin-avatars">
                    {admins.slice(0, 3).map((a, i) => (
                      <span
                        key={a.user_id}
                        className={`avatar avatar-${i}`}
                        title={a.user_id}
                      >
                        {a.user_id === "demo-owner"
                          ? "管"
                          : a.user_id.slice(0, 1).toUpperCase()}
                      </span>
                    ))}
                    <span className="muted small">
                      {admins.length}人の管理者
                    </span>
                  </div>
                  <div className="button-group">
                    <Link
                      className="btn btn-ghost"
                      to={`/admin/recruitments/${r.recruitment_id}/edit`}
                    >
                      募集を編集
                    </Link>
                    <Link
                      className="btn btn-secondary"
                      to={`/admin/shifts?recruitment=${r.recruitment_id}`}
                    >
                      シフトを管理 <ArrowRight size={15} />
                    </Link>
                  </div>
                </div>
                {expanded === r.recruitment_id && (
                  <div className="admin-panel">
                    <div className="flex-between">
                      <strong>共同管理者</strong>
                      <Button
                        variant="danger"
                        onClick={() => {
                          if (
                            window.confirm(
                              `「${r.name}」と関連するデモデータを削除しますか？`,
                            )
                          )
                            void run(
                              () =>
                                shiftService.deleteRecruitment(
                                  r.recruitment_id,
                                ),
                              "募集を削除しました。",
                            );
                        }}
                      >
                        <Trash2 size={15} />
                        募集を削除
                      </Button>
                    </div>
                    <p className="muted small">
                      デモ用の表示名です。Googleアカウントの権限付与は行われません。
                    </p>
                    {admins.map((a) => (
                      <div className="admin-item" key={a.user_id}>
                        <span>
                          {a.user_id === "demo-owner"
                            ? "デモ管理者（オーナー）"
                            : a.user_id}
                        </span>
                        {a.user_id !== "demo-owner" && (
                          <button
                            className="text-danger"
                            onClick={() =>
                              void run(
                                () =>
                                  shiftService.removeAdmin(
                                    r.recruitment_id,
                                    a.user_id,
                                  ),
                                "共同管理者を削除しました。",
                              )
                            }
                          >
                            削除
                          </button>
                        )}
                      </div>
                    ))}
                    <form
                      className="inline-form"
                      onSubmit={(e) => {
                        e.preventDefault();
                        void run(
                          () =>
                            shiftService.addAdmin(
                              r.recruitment_id,
                              adminInputs[r.recruitment_id] || "",
                            ),
                          "共同管理者を追加しました。",
                        ).then(() =>
                          setAdminInputs((v) => ({
                            ...v,
                            [r.recruitment_id]: "",
                          })),
                        );
                      }}
                    >
                      <Input
                        placeholder="表示名またはメールアドレス"
                        value={adminInputs[r.recruitment_id] || ""}
                        onChange={(e) =>
                          setAdminInputs((v) => ({
                            ...v,
                            [r.recruitment_id]: e.target.value,
                          }))
                        }
                      />
                      <Button type="submit" variant="secondary">
                        <UserPlus size={16} />
                        追加
                      </Button>
                    </form>
                  </div>
                )}
              </Card>
            );
          })
        ) : (
          <Empty
            icon={<CalendarDays />}
            title="まだ募集がありません"
            detail="最初の募集を作成してシフト管理を始めましょう。"
            action={
              <Button onClick={() => navigate("/admin/recruitments/new")}>
                募集を作成
              </Button>
            }
          />
        )}
      </div>
    </div>
  );
}
