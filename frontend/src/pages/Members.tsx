import { useState, type FormEvent } from "react";
import {
  Edit3,
  Plus,
  Search,
  Trash2,
  UserRound,
  UsersRound,
} from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { useApp } from "../AppContext";
import { shiftService } from "../services";
import { Button, Card, Empty, Field, Input, Select } from "../components/UI";
import type { MemberInput } from "../types";
import { initials } from "../utils";

export function Members() {
  const { data, run } = useApp();
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [editing, setEditing] = useState<MemberInput | null>(null);
  const [open, setOpen] = useState(false);
  if (!data) return null;
  const recruitmentId =
    Number(params.get("recruitment")) || data.recruitments[0]?.recruitment_id;
  const departments = data.departments.filter(
    (d) => d.recruitment_id === recruitmentId,
  );
  const members = data.members.filter(
    (m) =>
      m.recruitment_id === recruitmentId &&
      (filter === "all" || String(m.department_id) === filter) &&
      m.name.toLowerCase().includes(search.toLowerCase()),
  );
  const showForm = (member?: MemberInput) => {
    setEditing(
      member || {
        recruitment_id: recruitmentId,
        department_id: departments[0]?.department_id || 0,
        name: "",
        role: "GENERAL",
      },
    );
    setOpen(true);
  };
  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const saved = await run(
      () => shiftService.saveMember(editing),
      editing.member_id
        ? "メンバーを更新しました。"
        : "メンバーを追加しました。",
    );
    if (saved) setOpen(false);
  };
  return (
    <div className="page-container">
      <div className="page-heading with-action">
        <div>
          <div className="section-kicker">TEAM MANAGEMENT</div>
          <h1>メンバー管理</h1>
          <p>所属部署と役割を整理して、シフトの準備をしましょう。</p>
        </div>
        <Button onClick={() => showForm()} disabled={!departments.length}>
          <Plus size={18} />
          メンバーを追加
        </Button>
      </div>
      <Card className="toolbar">
        <div className="toolbar-controls">
          <Field label="募集を選択">
            <Select
              value={recruitmentId || ""}
              onChange={(e) => {
                setParams({ recruitment: e.target.value });
                setFilter("all");
              }}
            >
              {data.recruitments.map((r) => (
                <option key={r.recruitment_id} value={r.recruitment_id}>
                  {r.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="部署で絞り込み">
            <Select value={filter} onChange={(e) => setFilter(e.target.value)}>
              <option value="all">すべての部署</option>
              {departments.map((d) => (
                <option key={d.department_id} value={d.department_id}>
                  {d.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="名前で検索">
            <div className="search-wrap">
              <Search size={17} />
              <Input
                value={search}
                placeholder="メンバーを検索"
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </Field>
        </div>
      </Card>
      <div className="section-row">
        <div>
          <h2>メンバー一覧</h2>
          <p>所属部署に関係なく、勤務時は他部署へ配置できます。</p>
        </div>
        <span className="muted small">{members.length}人を表示</span>
      </div>
      <Card className="members-table-wrap">
        {members.length ? (
          <div className="table-scroll">
            <table className="members-table">
              <thead>
                <tr>
                  <th>メンバー</th>
                  <th>所属部署</th>
                  <th>役割</th>
                  <th>希望提出</th>
                  <th>操作</th>
                </tr>
              </thead>
              <tbody>
                {members.map((m, i) => {
                  const dept = departments.find(
                    (d) => d.department_id === m.department_id,
                  );
                  const submitted = data.availabilities.some(
                    (a) => a.member_id === m.member_id,
                  );
                  return (
                    <tr key={m.member_id}>
                      <td>
                        <div className="member-cell">
                          <span className={`avatar avatar-${i % 4}`}>
                            {initials(m.name)}
                          </span>
                          <strong>{m.name}</strong>
                        </div>
                      </td>
                      <td>
                        <span className="dept-chip">
                          {dept?.name || "未設定"}
                        </span>
                      </td>
                      <td>
                        <span
                          className={`role-chip ${m.role === "LEADER" ? "leader" : ""}`}
                        >
                          {m.role === "LEADER" ? "リーダー" : "一般"}
                        </span>
                      </td>
                      <td>
                        <span className={submitted ? "submitted" : "muted"}>
                          {submitted ? "● 提出済み" : "未提出"}
                        </span>
                      </td>
                      <td>
                        <div className="row-actions">
                          <button
                            className="icon-button"
                            aria-label={`${m.name}を編集`}
                            onClick={() => showForm(m)}
                          >
                            <Edit3 size={17} />
                          </button>
                          <button
                            className="icon-button danger"
                            aria-label={`${m.name}を削除`}
                            onClick={() => {
                              if (
                                window.confirm(
                                  `${m.name}を削除しますか？希望と配置も削除されます。`,
                                )
                              )
                                void run(
                                  () => shiftService.deleteMember(m.member_id),
                                  "メンバーを削除しました。",
                                );
                            }}
                          >
                            <Trash2 size={17} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty
            icon={<UsersRound />}
            title={
              search || filter !== "all"
                ? "該当するメンバーがいません"
                : "メンバーがまだいません"
            }
            detail="メンバーを登録してシフトを作成しましょう。"
          />
        )}
      </Card>
      {open && editing && (
        <div className="modal-backdrop" onMouseDown={() => setOpen(false)}>
          <div
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-label="メンバー編集"
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div className="modal-heading">
              <div className="feature-icon violet">
                <UserRound size={20} />
              </div>
              <div>
                <h2>
                  {editing.member_id ? "メンバーを編集" : "メンバーを追加"}
                </h2>
                <p>名前、所属部署、役割を入力してください。</p>
              </div>
            </div>
            <form onSubmit={save} className="form-fields">
              <Field label="名前 *">
                <Input
                  autoFocus
                  value={editing.name}
                  maxLength={100}
                  onChange={(e) =>
                    setEditing((v) => v && { ...v, name: e.target.value })
                  }
                  placeholder="例：田中 美咲"
                  required
                />
              </Field>
              <Field label="所属部署 *">
                <Select
                  value={editing.department_id}
                  onChange={(e) =>
                    setEditing(
                      (v) =>
                        v && { ...v, department_id: Number(e.target.value) },
                    )
                  }
                >
                  {departments.map((d) => (
                    <option key={d.department_id} value={d.department_id}>
                      {d.name}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="役割">
                <Select
                  value={editing.role}
                  onChange={(e) =>
                    setEditing(
                      (v) =>
                        v && {
                          ...v,
                          role: e.target.value as MemberInput["role"],
                        },
                    )
                  }
                >
                  <option value="GENERAL">一般</option>
                  <option value="LEADER">リーダー</option>
                </Select>
              </Field>
              <div className="modal-actions">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setOpen(false)}
                >
                  キャンセル
                </Button>
                <Button type="submit">保存する</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
