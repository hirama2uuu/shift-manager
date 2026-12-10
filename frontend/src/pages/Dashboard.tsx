import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  CalendarDays,
  Clock3,
  Copy,
  Link2,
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
  const [sharingId, setSharingId] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  if (!data) return null;
  return (
    <div className="page-container dashboard-page">
      <div className="page-heading with-action">
        <div>
          <h1>管理画面</h1>
        </div>
        <Link
          to="/admin/recruitments/new"
          className="btn btn-primary dashboard-create-button"
        >
          <Plus size={21} />
          新しい募集
        </Link>
      </div>
      <div className="section-row">
        <div>
          <h2>管理している募集</h2>
        </div>
        <div className="dashboard-list-actions">
          <Link to="/admin/members" className="text-link">
            <UsersRound size={17} />
            メンバー管理
          </Link>
          <span className="muted small">全 {data.recruitments.length} 件</span>
        </div>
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
                    {r.status === "OPEN" && (
                      <Button
                        variant="secondary"
                        onClick={() => {
                          setSharingId(
                            sharingId === r.recruitment_id
                              ? null
                              : r.recruitment_id,
                          );
                          setCopied(false);
                        }}
                      >
                        <Link2 size={15} /> 参加リンク
                      </Button>
                    )}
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
                {sharingId === r.recruitment_id && (
                  <div className="share-panel">
                    <strong>デモ用の参加リンク</strong>
                    <div className="edit-link-row">
                      <Input
                        readOnly
                        aria-label="参加リンク"
                        value={`${window.location.origin}/recruitments/${r.recruitment_id}/availability?demo=1`}
                        onFocus={(event) => event.target.select()}
                      />
                      <Button
                        variant="secondary"
                        onClick={() =>
                          void navigator.clipboard
                            .writeText(
                              `${window.location.origin}/recruitments/${r.recruitment_id}/availability?demo=1`,
                            )
                            .then(() => setCopied(true))
                            .catch(() => setCopied(false))
                        }
                      >
                        <Copy size={15} />
                        {copied ? "コピー済み" : "コピー"}
                      </Button>
                    </div>
                    <small>提出内容はこのブラウザ内のMockに保存されます。</small>
                  </div>
                )}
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
                          async () => {
                            await shiftService.addAdmin(
                              r.recruitment_id,
                              adminInputs[r.recruitment_id] || "",
                            );
                            return true;
                          },
                          "共同管理者を追加しました。",
                        ).then((saved) => {
                          if (saved) setAdminInputs((v) => ({
                            ...v,
                            [r.recruitment_id]: "",
                          }));
                        });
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
