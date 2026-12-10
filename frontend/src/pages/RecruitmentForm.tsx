import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, CalendarPlus, Plus, Trash2 } from "lucide-react";
import { useApp } from "../AppContext";
import { shiftService } from "../services";
import { Button, Card, Field, Input, Select, Textarea } from "../components/UI";
import type { DayInput, RecruitmentInput } from "../types";
import { allowsCrossDepartment } from "../utils";

const localDatetime = (iso: string) =>
  new Date(new Date(iso).getTime() + 9 * 3600000).toISOString().slice(0, 16);
const today = () =>
  new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10);
const blank = (): RecruitmentInput => ({
  name: "",
  description: "",
  deadline: "",
  status: "OPEN",
  slot_minutes: 30,
  allowCrossDepartment: false,
  days: [{ date: today(), start_time: "09:00", end_time: "17:00" }],
  departments: [{ name: "", defaultRequiredMembers: 2 }],
});

export function RecruitmentForm() {
  const { id } = useParams();
  const { data, run } = useApp();
  const navigate = useNavigate();
  const editing = !!id;
  const existing = data?.recruitments.find(
    (r) => r.recruitment_id === Number(id),
  );
  const [form, setForm] = useState<RecruitmentInput>(blank);
  const [error, setError] = useState("");
  const initializedFor = useRef<string | null>(null);
  useEffect(() => {
    const formKey = editing ? `edit:${id}` : "new";
    if (initializedFor.current === formKey) return;
    if (!editing) {
      initializedFor.current = formKey;
      setForm(blank());
      return;
    }
    if (existing && data) {
      initializedFor.current = formKey;
      setForm({
        recruitment_id: existing.recruitment_id,
        name: existing.name,
        description: existing.description || "",
        deadline: localDatetime(existing.deadline),
        status: existing.status,
        slot_minutes: existing.slot_minutes,
        allowCrossDepartment: allowsCrossDepartment(existing),
        days: data.days
          .filter((d) => d.recruitment_id === existing.recruitment_id)
          .map((d) => ({
            day_id: d.day_id,
            date: d.date,
            start_time: d.start_time.slice(0, 5),
            end_time: d.end_time.slice(0, 5),
          })),
        departments: data.departments
          .filter((d) => d.recruitment_id === existing.recruitment_id)
          .map((d) => ({ department_id: d.department_id, name: d.name })),
      });
    }
  }, [editing, id, existing, data]);
  if (!data) return null;
  if (editing && !existing)
    return <div className="page-container">募集が見つかりません。</div>;
  const changeDay = (index: number, patch: Partial<DayInput>) =>
    setForm((v) => ({
      ...v,
      days: v.days.map((d, i) => (i === index ? { ...d, ...patch } : d)),
    }));
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    if (
      !form.name.trim() ||
      !form.deadline ||
      form.days.some((d) => !d.date || d.start_time >= d.end_time) ||
      form.departments.some(
        (d) =>
          !d.name.trim() ||
          (!editing &&
            (d.defaultRequiredMembers === undefined ||
              !Number.isInteger(d.defaultRequiredMembers) ||
              (d.defaultRequiredMembers ?? -1) < 0)),
      )
    ) {
      setError("必須項目と開催日時を確認してください。");
      return;
    }
    if (editing) {
      const removed = data.departments.filter(
        (d) =>
          d.recruitment_id === Number(id) &&
          !form.departments.some((fd) => fd.department_id === d.department_id),
      );
      if (
        removed.some((d) =>
          data.members.some((m) => m.department_id === d.department_id),
        ) &&
        !window.confirm(
          "削除する部署のメンバーと関連する希望・配置も削除されます。続けますか？",
        )
      )
        return;
    }
    const saved = await run(
      () => shiftService.saveRecruitment(form),
      editing ? "募集を更新しました。" : "募集を作成しました。",
    );
    if (saved) navigate("/admin");
  };
  return (
    <div className="page-container form-page">
      <Link className="back-link" to="/admin">
        <ArrowLeft size={16} />
        ダッシュボードへ戻る
      </Link>
      <div className="page-heading">
        <div>
          <h1>{editing ? "募集を編集" : "新しい募集を作成"}</h1>
          <p>開催日や部署を設定して、参加者の勤務希望を集めましょう。</p>
        </div>
      </div>
      <form onSubmit={submit} className="form-stack">
        <Card className="form-card">
          <div className="form-section-heading">
            <div className="section-number">01</div>
            <div>
              <h2>基本情報</h2>
              <p>募集の名前と案内を入力します。</p>
            </div>
          </div>
          <div className="form-fields">
            <Field label="募集名 *">
              <Input
                value={form.name}
                maxLength={100}
                placeholder="例：蒼空祭 2026"
                onChange={(e) =>
                  setForm((v) => ({ ...v, name: e.target.value }))
                }
              />
            </Field>
            <Field label="説明">
              <Textarea
                rows={3}
                value={form.description}
                placeholder="イベントの内容や参加者への案内を入力"
                onChange={(e) =>
                  setForm((v) => ({ ...v, description: e.target.value }))
                }
              />
            </Field>
            <div className="form-two">
              <Field label="勤務希望の提出締切 *">
                <Input
                  type="datetime-local"
                  value={form.deadline}
                  onChange={(e) =>
                    setForm((v) => ({ ...v, deadline: e.target.value }))
                  }
                />
              </Field>
              <Field label="募集ステータス">
                <Select
                  value={form.status}
                  onChange={(e) =>
                    setForm((v) => ({
                      ...v,
                      status: e.target.value as RecruitmentInput["status"],
                    }))
                  }
                >
                  <option value="OPEN">募集中</option>
                  <option value="CLOSED">締切済み</option>
                  <option value="PUBLISHED">公開中</option>
                </Select>
              </Field>
            </div>
          </div>
        </Card>
        <Card className="form-card">
          <div className="form-section-heading">
            <div className="section-number">02</div>
            <div>
              <h2>開催日と時間</h2>
              <p>日付ごとに勤務可能な時間帯を指定します。</p>
            </div>
          </div>
          <div className="form-fields">
            <Field
              label="時間枠の刻み幅"
              hint={
                editing
                  ? "募集作成後は変更できません。"
                  : "作成後は変更できません。初期値は30分です。"
              }
            >
              <Select
                value={form.slot_minutes}
                disabled={editing}
                onChange={(e) =>
                  setForm((v) => ({
                    ...v,
                    slot_minutes: Number(e.target.value),
                  }))
                }
              >
                <option value={30}>30分</option>
                <option value={60}>60分</option>
                <option value={15}>15分</option>
              </Select>
            </Field>
            {form.days.map((day, index) => (
              <div className="repeat-row" key={index}>
                <div className="repeat-row-title">
                  <span>開催日 {index + 1}</span>
                  {form.days.length > 1 && (
                    <button
                      type="button"
                      className="icon-button danger"
                      aria-label="開催日を削除"
                      onClick={() =>
                        setForm((v) => ({
                          ...v,
                          days: v.days.filter((_, i) => i !== index),
                        }))
                      }
                    >
                      <Trash2 size={17} />
                    </button>
                  )}
                </div>
                <div className="form-three">
                  <Field label="日付">
                    <Input
                      type="date"
                      value={day.date}
                      onChange={(e) =>
                        changeDay(index, { date: e.target.value })
                      }
                    />
                  </Field>
                  <Field label="開始">
                    <Input
                      type="time"
                      value={day.start_time}
                      onChange={(e) =>
                        changeDay(index, { start_time: e.target.value })
                      }
                    />
                  </Field>
                  <Field label="終了">
                    <Input
                      type="time"
                      value={day.end_time}
                      onChange={(e) =>
                        changeDay(index, { end_time: e.target.value })
                      }
                    />
                  </Field>
                </div>
              </div>
            ))}
            <Button
              type="button"
              variant="secondary"
              className="add-row"
              onClick={() =>
                setForm((v) => ({
                  ...v,
                  days: [
                    ...v.days,
                    { date: today(), start_time: "09:00", end_time: "17:00" },
                  ],
                }))
              }
            >
              <CalendarPlus size={17} />
              開催日を追加
            </Button>
          </div>
        </Card>
        <Card className="form-card">
          <div className="form-section-heading">
            <div className="section-number">03</div>
            <div>
              <h2>部署</h2>
              <p>メンバーの所属先と、シフト表の列になります。</p>
            </div>
          </div>
          <div className="form-fields">
            {form.departments.map((dept, index) => (
              <div className="inline-form department-row" key={index}>
                <Input
                  value={dept.name}
                  maxLength={100}
                  placeholder={`部署 ${index + 1} の名前`}
                  onChange={(e) =>
                    setForm((v) => ({
                      ...v,
                      departments: v.departments.map((d, i) =>
                        i === index ? { ...d, name: e.target.value } : d,
                      ),
                    }))
                  }
                />
                {!editing && (
                  <label className="department-default-field">
                    <span>必要人数の初期値</span>
                    <Input
                      type="number"
                      min={0}
                      step={1}
                      value={dept.defaultRequiredMembers ?? 2}
                      onChange={(e) =>
                        setForm((v) => ({
                          ...v,
                          departments: v.departments.map((d, i) =>
                            i === index
                              ? { ...d, defaultRequiredMembers: Number(e.target.value) }
                              : d,
                          ),
                        }))
                      }
                    />
                  </label>
                )}
                {form.departments.length > 1 && (
                  <button
                    type="button"
                    className="icon-button danger"
                    aria-label="部署を削除"
                    onClick={() =>
                      setForm((v) => ({
                        ...v,
                        departments: v.departments.filter(
                          (_, i) => i !== index,
                        ),
                      }))
                    }
                  >
                    <Trash2 size={17} />
                  </button>
                )}
              </div>
            ))}
            <Button
              type="button"
              variant="secondary"
              className="add-row"
              onClick={() =>
                setForm((v) => ({
                  ...v,
                  departments: [
                    ...v.departments,
                    { name: "", defaultRequiredMembers: 2 },
                  ],
                }))
              }
            >
              <Plus size={17} />
              部署を追加
            </Button>
            <Field
              label="所属部署以外への配置を許可する"
              hint={editing ? "作成後は変更できません。" : undefined}
            >
              <Select
                value={form.allowCrossDepartment ? "allow" : "deny"}
                disabled={editing}
                onChange={(e) =>
                  setForm((value) => ({
                    ...value,
                    allowCrossDepartment: e.target.value === "allow",
                  }))
                }
              >
                <option value="deny">許可しない</option>
                <option value="allow">許可する</option>
              </Select>
            </Field>
          </div>
        </Card>
        {error && <p className="form-error">{error}</p>}
        <div className="form-footer">
          <Link to="/admin" className="btn btn-secondary">
            キャンセル
          </Link>
          <Button type="submit">
            {editing ? "変更を保存" : "募集を作成"}{" "}
            <ArrowLeft size={16} className="rotate-180" />
          </Button>
        </div>
      </form>
    </div>
  );
}
