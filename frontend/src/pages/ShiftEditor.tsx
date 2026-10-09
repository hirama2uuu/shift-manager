import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  AlertTriangle,
  Check,
  CircleAlert,
  Info,
  Save,
  Sparkles,
  UsersRound,
  X,
} from "lucide-react";
import { useApp } from "../AppContext";
import { shiftService } from "../services";
import { Button, Card, Empty, Field, Select } from "../components/UI";
import type { Assignment, WorkSlot } from "../types";
import {
  displayTime,
  formatDate,
  slotsForDay,
  toMinutes,
  toTime,
} from "../utils";

export function ShiftEditor() {
  const { data, run } = useApp();
  const [params, setParams] = useSearchParams();
  const [dayId, setDayId] = useState<number>(0);
  const [preview, setPreview] = useState<Assignment[] | null>(null);
  const [previewWarnings, setPreviewWarnings] = useState<string[]>([]);
  const [editingWorkId, setEditingWorkId] = useState<number | null>(null);
  const [publishConfirm, setPublishConfirm] = useState(false);
  const [filterDept, setFilterDept] = useState("all");
  const recruitmentId =
    Number(params.get("recruitment")) ||
    data?.recruitments[0]?.recruitment_id ||
    0;
  const recruitment = data?.recruitments.find(
    (r) => r.recruitment_id === recruitmentId,
  );
  const days = useMemo(
    () =>
      data?.days
        .filter((d) => d.recruitment_id === recruitmentId)
        .sort((a, b) => a.date.localeCompare(b.date)) || [],
    [data, recruitmentId],
  );
  useEffect(() => {
    if (days.length && !days.some((d) => d.day_id === dayId))
      setDayId(days[0].day_id);
  }, [days, dayId]);
  useEffect(() => {
    setPreview(null);
    setPreviewWarnings([]);
    setFilterDept("all");
  }, [recruitmentId]);
  if (!data) return null;
  const departments = data.departments.filter(
    (d) =>
      d.recruitment_id === recruitmentId &&
      (filterDept === "all" || String(d.department_id) === filterDept),
  );
  const day = days.find((d) => d.day_id === dayId);
  const slots = day ? slotsForDay(day, data.timeSlots) : [];
  const assignments = preview ?? data.assignments;
  const allWork = data.workSlots.filter(
    (w) => w.recruitment_id === recruitmentId,
  );
  const members = data.members.filter(
    (m) => m.recruitment_id === recruitmentId,
  );
  const available = new Set(
    data.availabilities.map((a) => `${a.member_id}:${a.time_slot_id}`),
  );
  const issuesFor = (work: WorkSlot) => {
    const here = assignments.filter(
      (a) => a.work_slot_id === work.work_slot_id,
    );
    const leaders = here.filter(
      (a) =>
        members.find((m) => m.member_id === a.member_id)?.role === "LEADER",
    ).length;
    const warnings: string[] = [];
    if (here.length < work.required_members)
      warnings.push(`人数不足 ${here.length}/${work.required_members}`);
    if (leaders < work.required_leaders)
      warnings.push(`リーダー不足 ${leaders}/${work.required_leaders}`);
    if (here.some((a) => !available.has(`${a.member_id}:${work.time_slot_id}`)))
      warnings.push("希望外の配置");
    if (
      here.some(
        (a) =>
          assignments.filter(
            (other) =>
              other.member_id === a.member_id &&
              other.time_slot_id === work.time_slot_id,
          ).length > 1,
      )
    )
      warnings.push("二重勤務");
    return warnings;
  };
  const visibleWork = allWork.filter(
    (w) =>
      slots.some((s) => s.time_slot_id === w.time_slot_id) &&
      departments.some((d) => d.department_id === w.department_id),
  );
  const warningCount = visibleWork.reduce(
    (sum, w) => sum + issuesFor(w).length,
    0,
  );
  const assignedCount = assignments.filter(
    (a) =>
      a.recruitment_id === recruitmentId &&
      slots.some((s) => s.time_slot_id === a.time_slot_id),
  ).length;
  const editingWork = editingWorkId
    ? data.workSlots.find((w) => w.work_slot_id === editingWorkId)
    : null;
  const generate = async () => {
    const result = await run(() => shiftService.generatePreview(recruitmentId));
    if (result) {
      setPreview(result.assignments);
      setPreviewWarnings(result.warnings);
    }
  };
  const toggleMember = async (work: WorkSlot, memberId: number) => {
    const assigned = assignments.some(
      (a) => a.work_slot_id === work.work_slot_id && a.member_id === memberId,
    );
    if (preview)
      setPreview((current) =>
        current
          ? assigned
            ? current.filter(
                (a) =>
                  !(
                    a.work_slot_id === work.work_slot_id &&
                    a.member_id === memberId
                  ),
              )
            : [
                ...current,
                {
                  member_id: memberId,
                  work_slot_id: work.work_slot_id,
                  time_slot_id: work.time_slot_id,
                  recruitment_id: recruitmentId,
                },
              ]
          : current,
      );
    else
      await run(
        () =>
          shiftService.setAssignment({
            work_slot_id: work.work_slot_id,
            member_id: memberId,
            assigned: !assigned,
          }),
        "配置を更新しました。",
      );
  };
  const updateRequirement = (
    work: WorkSlot,
    key: "required_members" | "required_leaders",
    value: number,
  ) => {
    const next = {
      required_members: work.required_members,
      required_leaders: work.required_leaders,
      [key]: value,
    };
    void run(
      () =>
        shiftService.updateRequirement({
          work_slot_id: work.work_slot_id,
          ...next,
        }),
      "必要人数を更新しました。",
    );
  };
  return (
    <div className="page-container shift-page">
      <div className="page-heading with-action">
        <div>
          <div className="section-kicker">SHIFT PLANNING</div>
          <h1>シフト作成・管理</h1>
          <p>希望と必要人数を見ながら、最適なシフトに調整しましょう。</p>
        </div>
        <div className="button-group">
          <Button
            variant="secondary"
            onClick={() => void generate()}
            disabled={!recruitment}
          >
            <Sparkles size={17} />
            自動生成
          </Button>
          <Button
            onClick={() => setPublishConfirm(true)}
            disabled={!recruitment}
          >
            シフトを公開
          </Button>
        </div>
      </div>
      <Card className="shift-toolbar">
        <div className="toolbar-controls">
          <Field label="募集">
            <Select
              value={recruitmentId || ""}
              onChange={(e) => {
                setParams({ recruitment: e.target.value });
                setDayId(0);
              }}
            >
              {data.recruitments.map((r) => (
                <option key={r.recruitment_id} value={r.recruitment_id}>
                  {r.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="開催日">
            <Select
              value={dayId || ""}
              onChange={(e) => setDayId(Number(e.target.value))}
            >
              {days.map((d) => (
                <option key={d.day_id} value={d.day_id}>
                  {formatDate(d.date)}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="部署">
            <Select
              value={filterDept}
              onChange={(e) => setFilterDept(e.target.value)}
            >
              <option value="all">すべての部署</option>
              {data.departments
                .filter((d) => d.recruitment_id === recruitmentId)
                .map((d) => (
                  <option key={d.department_id} value={d.department_id}>
                    {d.name}
                  </option>
                ))}
            </Select>
          </Field>
        </div>
      </Card>
      {preview && (
        <div className="preview-banner">
          <div>
            <Sparkles size={20} />
            <span>
              <strong>自動生成のプレビュー</strong>
              <small>
                保存するまで公開中の配置には反映されません。
                {previewWarnings.length
                  ? `不足の候補 ${previewWarnings.length}件`
                  : ""}
              </small>
            </span>
          </div>
          <div className="button-group">
            <Button variant="ghost" onClick={() => setPreview(null)}>
              破棄
            </Button>
            <Button
              onClick={() =>
                void run(
                  () => shiftService.saveGenerated(recruitmentId, preview),
                  "自動生成したシフトを保存しました。",
                ).then(() => setPreview(null))
              }
            >
              <Save size={16} />
              結果を保存
            </Button>
          </div>
        </div>
      )}
      <div className="shift-stats">
        <span>
          <UsersRound size={17} />
          配置 <strong>{assignedCount}</strong> 件
        </span>
        <span className={warningCount ? "warning-text" : "success-text"}>
          <CircleAlert size={17} />
          警告 <strong>{warningCount}</strong> 件
        </span>
        <span>
          <Info size={17} />
          希望外も配置可能・警告で表示
        </span>
      </div>
      {!recruitment || !day || !departments.length ? (
        <Empty
          icon={<UsersRound />}
          title="シフトの設定がありません"
          detail="募集の開催日と部署を設定してください。"
        />
      ) : (
        <Card className="shift-table-card">
          <div className="shift-table-header">
            <div>
              <h2>{formatDate(day.date)} のシフト表</h2>
              <p>
                {displayTime(day.start_time)} – {displayTime(day.end_time)} ·{" "}
                {recruitment.slot_minutes}分刻み
              </p>
            </div>
            <span className="table-tip">セルをクリックして配置を編集</span>
          </div>
          <div className="shift-table-scroll">
            <table className="shift-table">
              <thead>
                <tr>
                  <th className="time-col">時間</th>
                  {departments.map((d) => (
                    <th key={d.department_id}>
                      <span className="department-heading">{d.name}</span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {slots.map((slot) => (
                  <tr key={slot.time_slot_id}>
                    <th className="time-col">
                      <strong>{displayTime(slot.start_time)}</strong>
                      <small>
                        {toTime(
                          toMinutes(slot.start_time) + recruitment.slot_minutes,
                        )}
                      </small>
                    </th>
                    {departments.map((dept) => {
                      const work = allWork.find(
                        (w) =>
                          w.time_slot_id === slot.time_slot_id &&
                          w.department_id === dept.department_id,
                      );
                      if (!work) return <td key={dept.department_id} />;
                      const here = assignments.filter(
                        (a) => a.work_slot_id === work.work_slot_id,
                      );
                      const issues = issuesFor(work);
                      const eligible = data.availabilities.filter(
                        (a) =>
                          a.time_slot_id === slot.time_slot_id &&
                          members.some((m) => m.member_id === a.member_id),
                      ).length;
                      return (
                        <td key={dept.department_id}>
                          <div
                            className={`shift-cell ${issues.length ? "shift-cell-warning" : ""}`}
                          >
                            <div className="cell-top">
                              <span className="cell-count">
                                {here.length}/{work.required_members} 人
                              </span>
                              <span className="cell-available">
                                希望 {eligible}人
                              </span>
                            </div>
                            <button
                              className="cell-people"
                              onClick={() =>
                                setEditingWorkId(work.work_slot_id)
                              }
                              aria-label={`${dept.name} ${displayTime(slot.start_time)}の配置を編集`}
                            >
                              {here.length ? (
                                here.map((a) => {
                                  const member = members.find(
                                    (m) => m.member_id === a.member_id,
                                  );
                                  const outside = !available.has(
                                    `${a.member_id}:${slot.time_slot_id}`,
                                  );
                                  return (
                                    <span
                                      className={`person-chip ${outside ? "person-outside" : ""}`}
                                      key={a.member_id}
                                    >
                                      {member?.name || "不明"}
                                      {member?.role === "LEADER" && <b>L</b>}
                                    </span>
                                  );
                                })
                              ) : (
                                <span className="assign-placeholder">
                                  ＋ メンバーを配置
                                </span>
                              )}
                            </button>
                            <div className="cell-bottom">
                              <label title="必要人数">
                                人数{" "}
                                <input
                                  type="number"
                                  min="0"
                                  max="99"
                                  aria-label={`${dept.name} ${displayTime(slot.start_time)}の必要人数`}
                                  value={work.required_members}
                                  onChange={(e) =>
                                    updateRequirement(
                                      work,
                                      "required_members",
                                      Number(e.target.value),
                                    )
                                  }
                                />
                              </label>
                              <label title="必要リーダー数">
                                L{" "}
                                <input
                                  type="number"
                                  min="0"
                                  max="99"
                                  aria-label={`${dept.name} ${displayTime(slot.start_time)}の必要リーダー数`}
                                  value={work.required_leaders}
                                  onChange={(e) =>
                                    updateRequirement(
                                      work,
                                      "required_leaders",
                                      Number(e.target.value),
                                    )
                                  }
                                />
                              </label>
                            </div>
                            {issues.length > 0 && (
                              <div className="cell-warnings">
                                {issues.map((warning) => (
                                  <span key={warning}>
                                    <AlertTriangle size={12} />
                                    {warning}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
      {editingWork && (
        <div
          className="modal-backdrop"
          onMouseDown={() => setEditingWorkId(null)}
        >
          <div
            className="modal assignment-modal"
            role="dialog"
            aria-modal="true"
            aria-label="配置を編集"
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div className="flex-between">
              <div>
                <div className="section-kicker">MANUAL ASSIGNMENT</div>
                <h2>配置を編集</h2>
                <p>
                  {
                    data.departments.find(
                      (d) => d.department_id === editingWork.department_id,
                    )?.name
                  }{" "}
                  ·{" "}
                  {displayTime(
                    data.timeSlots.find(
                      (s) => s.time_slot_id === editingWork.time_slot_id,
                    )?.start_time || "",
                  )}
                </p>
              </div>
              <button
                className="icon-button"
                aria-label="閉じる"
                onClick={() => setEditingWorkId(null)}
              >
                <X size={20} />
              </button>
            </div>
            <div className="info-strip">
              <Info size={16} />
              他部署のメンバーや希望外の時間も配置できます。問題がある場合は警告が表示されます。
            </div>
            <div className="assignment-list">
              {members.map((member) => {
                const checked = assignments.some(
                  (a) =>
                    a.work_slot_id === editingWork.work_slot_id &&
                    a.member_id === member.member_id,
                );
                const isAvailable = available.has(
                  `${member.member_id}:${editingWork.time_slot_id}`,
                );
                const home = data.departments.find(
                  (d) => d.department_id === member.department_id,
                )?.name;
                return (
                  <button
                    className={`assignment-option ${checked ? "selected" : ""}`}
                    key={member.member_id}
                    onClick={() =>
                      void toggleMember(editingWork, member.member_id)
                    }
                  >
                    <span className={`check-box ${checked ? "checked" : ""}`}>
                      {checked && <Check size={15} />}
                    </span>
                    <span className="avatar avatar-0">
                      {member.name.slice(0, 1)}
                    </span>
                    <span className="assignment-name">
                      <strong>{member.name}</strong>
                      <small>
                        {home} ·{" "}
                        {member.role === "LEADER" ? "リーダー" : "一般"}
                      </small>
                    </span>
                    <span
                      className={`availability-tag ${isAvailable ? "yes" : "no"}`}
                    >
                      {isAvailable ? "希望あり" : "希望外"}
                    </span>
                  </button>
                );
              })}
            </div>
            <Button
              className="full-width"
              onClick={() => setEditingWorkId(null)}
            >
              完了
            </Button>
          </div>
        </div>
      )}
      {publishConfirm && (
        <div
          className="modal-backdrop"
          onMouseDown={() => setPublishConfirm(false)}
        >
          <div
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-label="シフトを公開"
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div className="modal-heading">
              <div className="feature-icon violet">
                <UsersRound size={20} />
              </div>
              <div>
                <h2>シフトを公開しますか？</h2>
                <p>保存済みの配置が参加者向け画面に表示されます。</p>
              </div>
            </div>
            {warningCount > 0 && (
              <div className="warning-strip">
                <AlertTriangle size={16} />
                現在の表示範囲に警告が {warningCount}{" "}
                件あります。確認してから公開してください。
              </div>
            )}
            {preview && (
              <div className="info-strip">
                <Info size={16} />
                自動生成のプレビューは未保存です。公開されるのは保存済みの配置です。
              </div>
            )}
            <div className="modal-actions">
              <Button
                variant="secondary"
                onClick={() => setPublishConfirm(false)}
              >
                キャンセル
              </Button>
              <Button
                onClick={() =>
                  void run(
                    () => shiftService.publish(recruitmentId),
                    "シフトを公開しました。",
                  ).then(() => setPublishConfirm(false))
                }
              >
                公開する
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
