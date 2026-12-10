import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  AlertTriangle,
  CircleAlert,
  Crown,
  Info,
  Save,
  UsersRound,
  X,
} from "lucide-react";
import { useApp } from "../AppContext";
import { shiftService } from "../services";
import { Button, Card, Empty, Field, Select } from "../components/UI";
import { PreferredCoworkersPanel } from "../components/PreferredCoworkersPanel";
import type { Assignment, Member, WorkSlot } from "../types";
import {
  allowsCrossDepartment,
  displayTime,
  formatDate,
  slotsForDay,
  toMinutes,
  toTime,
} from "../utils";

type PickedMember = {
  memberId: number;
  timeSlotId: number;
  fromWorkSlotId: number | null;
};

export function ShiftEditor() {
  const { data, run } = useApp();
  const [params, setParams] = useSearchParams();
  const [dayId, setDayId] = useState<number>(0);
  const [preview, setPreview] = useState<Assignment[] | null>(null);
  const [publishConfirm, setPublishConfirm] = useState(false);
  const [filterDept, setFilterDept] = useState("all");
  const [pickedMember, setPickedMember] = useState<PickedMember | null>(null);
  const [draggedMember, setDraggedMember] = useState<PickedMember | null>(null);
  const [dropTarget, setDropTarget] = useState<string | null>(null);
  const [roleEditorOpen, setRoleEditorOpen] = useState(false);
  const [selectedWorkId, setSelectedWorkId] = useState<number | null>(null);
  const [moveError, setMoveError] = useState("");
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
    setFilterDept("all");
    setPickedMember(null);
    setDraggedMember(null);
    setSelectedWorkId(null);
  }, [recruitmentId]);
  useEffect(() => {
    setPickedMember(null);
    setDraggedMember(null);
    setSelectedWorkId(null);
  }, [dayId, filterDept]);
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
  const memberById = new Map(members.map((m) => [m.member_id, m]));
  const available = new Set(
    data.availabilities.map((a) => `${a.member_id}:${a.time_slot_id}`),
  );
  const issuesFor = (work: WorkSlot) => {
    const here = assignments.filter(
      (a) => a.work_slot_id === work.work_slot_id,
    );
    const leaders = here.filter(
      (a) => memberById.get(a.member_id)?.role === "LEADER",
    ).length;
    const warnings: string[] = [];
    if (here.length < work.required_members)
      warnings.push(`人数不足 ${here.length}/${work.required_members}`);
    if (leaders < work.required_leaders)
      warnings.push(`リーダー不足 ${leaders}/${work.required_leaders}`);
    const outside = here
      .filter((a) => !available.has(`${a.member_id}:${work.time_slot_id}`))
      .map((a) => memberById.get(a.member_id)?.name || "不明");
    if (outside.length) warnings.push(`希望外の配置: ${outside.join("、")}`);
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
  const selectedWork = allWork.find((w) => w.work_slot_id === selectedWorkId);
  const selectedSlot = slots.find(
    (s) => s.time_slot_id === selectedWork?.time_slot_id,
  );
  const selectedDepartment = data.departments.find(
    (d) => d.department_id === selectedWork?.department_id,
  );
  const generate = async () => {
    const result = await run(() => shiftService.generatePreview(recruitmentId));
    if (result) {
      setPreview(result.assignments);
      setPickedMember(null);
    }
  };
  const moveMember = async (
    picked: PickedMember,
    toWorkSlotId: number | null,
  ) => {
    if (picked.fromWorkSlotId === toWorkSlotId) {
      setPickedMember(null);
      return;
    }
    const target =
      toWorkSlotId === null
        ? null
        : allWork.find((w) => w.work_slot_id === toWorkSlotId);
    const source = allWork.find(
      (w) => w.work_slot_id === picked.fromWorkSlotId,
    );
    if (
      target &&
      recruitment &&
      !allowsCrossDepartment(recruitment) &&
      memberById.get(picked.memberId)?.department_id !== target.department_id
    ) {
      setMoveError("この募集では所属部署以外へ配置できません。");
      return;
    }
    if (
      target &&
      assignments.some(
        (a) =>
          a.member_id === picked.memberId &&
          a.time_slot_id === target.time_slot_id &&
          a.work_slot_id !== source?.work_slot_id,
      )
    ) {
      setMoveError("移動先の時間帯には既に配置されています。");
      return;
    }
    setMoveError("");
    if (preview) {
      setPreview((current) => {
        if (!current) return current;
        const next = current.filter(
          (a) =>
            !(
              a.member_id === picked.memberId &&
              a.work_slot_id === picked.fromWorkSlotId &&
              a.time_slot_id === picked.timeSlotId
            ),
        );
        if (
          target &&
          !next.some(
            (a) =>
              a.member_id === picked.memberId &&
              a.work_slot_id === target.work_slot_id,
          )
        )
          next.push({
            member_id: picked.memberId,
            work_slot_id: target.work_slot_id,
            time_slot_id: target.time_slot_id,
            recruitment_id: recruitmentId,
          });
        return next;
      });
    } else {
      const moved = await run(async () => {
        await shiftService.moveAssignment({
          member_id: picked.memberId,
          time_slot_id: picked.timeSlotId,
          from_work_slot_id: picked.fromWorkSlotId,
          to_work_slot_id: toWorkSlotId,
        });
        return true;
      }, "配置を更新しました。");
      if (!moved) return;
    }
    setPickedMember(null);
    setDraggedMember(null);
    setDropTarget(null);
  };
  const toggleRole = async (member: Member) => {
    await run(
      () =>
        shiftService.saveMember({
          member_id: member.member_id,
          recruitment_id: member.recruitment_id,
          department_id: member.department_id,
          name: member.name,
          role: member.role === "LEADER" ? "GENERAL" : "LEADER",
        }),
      "リーダー設定を更新しました。",
    );
  };
  const pick = (person: PickedMember) => {
    setMoveError("");
    setPickedMember((current) =>
      current?.memberId === person.memberId &&
      current.timeSlotId === person.timeSlotId &&
      current.fromWorkSlotId === person.fromWorkSlotId
        ? null
        : person,
    );
  };
  const drop = (toWorkSlotId: number | null) => {
    if (draggedMember) void moveMember(draggedMember, toWorkSlotId);
  };
  const updateRequirement = (
    work: WorkSlot,
    key: "required_members" | "required_leaders",
    value: number,
  ) => {
    if (!Number.isInteger(value) || value < 0) return;
    const next = {
      required_members: work.required_members,
      required_leaders: work.required_leaders,
      [key]: value,
    };
    if (key === "required_members")
      next.required_leaders = Math.min(next.required_leaders, value);
    else next.required_leaders = Math.min(value, next.required_members);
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
        <h1>シフト作成・管理</h1>
        <div className="button-group">
          <Button
            variant="secondary"
            onClick={() => setRoleEditorOpen(true)}
            disabled={!recruitment}
          >
            <Crown size={17} />
            リーダー設定
          </Button>
          <Button
            variant="secondary"
            onClick={() => void generate()}
            disabled={!recruitment}
          >
            おすすめシフト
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
            <strong>おすすめシフトのプレビュー</strong>
          </div>
          <div className="button-group">
            <Button
              variant="ghost"
              onClick={() => {
                setPreview(null);
              }}
            >
              破棄
            </Button>
            <Button
              onClick={() =>
                void run(async () => {
                  await shiftService.saveGenerated(recruitmentId, preview);
                  return true;
                }, "おすすめシフトを保存しました。").then((saved) => {
                  if (saved) {
                    setPreview(null);
                  }
                })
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
          <UsersRound size={16} />
          配置 <strong>{assignedCount}</strong> 件
        </span>
        {warningCount > 0 && (
          <span className="warning-text">
            <CircleAlert size={16} />
            警告 <strong>{warningCount}</strong> 件
          </span>
        )}
        {pickedMember && (
          <div className="shift-selected-actions">
            <button
              className="shift-selection"
              type="button"
              onClick={() => setPickedMember(null)}
            >
              {memberById.get(pickedMember.memberId)?.name}を選択中 · 解除
            </button>
            {pickedMember.fromWorkSlotId !== null && (
              <button
                className="shift-selection"
                type="button"
                onClick={() => void moveMember(pickedMember, null)}
              >
                控えに戻す
              </button>
            )}
          </div>
        )}
        {moveError && (
          <span className="warning-text" role="alert">
            {moveError}
          </span>
        )}
      </div>
      <PreferredCoworkersPanel
        key={recruitmentId}
        members={members}
        preferences={data.preferredCoworkers.filter(
          (link) => link.recruitment_id === recruitmentId,
        )}
        pendingNames={(data.preferredCoworkerNames ?? []).filter(
          (wish) => wish.recruitment_id === recruitmentId,
        )}
        departments={departments}
        onResolve={(wishId, targetId) => {
          void run(
            () => shiftService.resolvePreferredCoworkerName(wishId, targetId),
            "希望を紐付けました。",
          );
        }}
      />
      {!recruitment || !day || !departments.length ? (
        <Empty
          icon={<UsersRound />}
          title="シフトの設定がありません"
          detail="募集の開催日と部署を設定してください。"
        />
      ) : (
        <div className={`shift-workspace ${selectedWork ? "has-detail" : ""}`}>
          <Card className="shift-table-card">
            <div className="shift-table-header">
              <h2>{formatDate(day.date)} のシフト表</h2>
              <span>
                {displayTime(day.start_time)}–{displayTime(day.end_time)} ·{" "}
                {recruitment.slot_minutes}分刻み
              </span>
            </div>
            <div className="shift-table-scroll">
              <table className="shift-table shift-compact-table">
                <thead>
                  <tr>
                    <th className="time-col">時間</th>
                    {departments.map((dept, index) => (
                      <th
                        key={dept.department_id}
                        className={`dept-tone-${index % 4}`}
                      >
                        <span className="department-heading">{dept.name}</span>
                      </th>
                    ))}
                    <th className="reserve-col">控え</th>
                  </tr>
                </thead>
                <tbody>
                  {slots.map((slot) => {
                    const reserve = members
                      .filter(
                        (member) =>
                          !assignments.some(
                            (a) =>
                              a.member_id === member.member_id &&
                              a.time_slot_id === slot.time_slot_id,
                          ),
                      )
                      .sort(
                        (a, b) =>
                          Number(
                            available.has(
                              `${b.member_id}:${slot.time_slot_id}`,
                            ),
                          ) -
                            Number(
                              available.has(
                                `${a.member_id}:${slot.time_slot_id}`,
                              ),
                            ) ||
                          Number(b.role === "LEADER") -
                            Number(a.role === "LEADER") ||
                          a.member_id - b.member_id,
                      );
                    const reserveKey = `${slot.time_slot_id}:reserve`;
                    return (
                      <tr key={slot.time_slot_id}>
                        <th className="time-col">
                          <strong>{displayTime(slot.start_time)}</strong>
                        </th>
                        {departments.map((dept, index) => {
                          const work = allWork.find(
                            (w) =>
                              w.time_slot_id === slot.time_slot_id &&
                              w.department_id === dept.department_id,
                          );
                          if (!work) return <td key={dept.department_id} />;
                          const here = assignments
                            .filter((a) => a.work_slot_id === work.work_slot_id)
                            .sort(
                              (a, b) =>
                                Number(
                                  memberById.get(b.member_id)?.role ===
                                    "LEADER",
                                ) -
                                Number(
                                  memberById.get(a.member_id)?.role ===
                                    "LEADER",
                                ),
                            );
                          const issues = issuesFor(work);
                          const targetKey = `${slot.time_slot_id}:${work.work_slot_id}`;
                          return (
                            <td
                              key={dept.department_id}
                              className={`dept-tone-${index % 4} ${dropTarget === targetKey ? "drop-active" : ""} ${selectedWorkId === work.work_slot_id ? "active-cell" : ""}`}
                              tabIndex={0}
                              aria-label={`${displayTime(slot.start_time)} ${dept.name} ${here.length}/${work.required_members}人${issues.length ? ` 警告${issues.length}件` : ""}`}
                              onClick={() => {
                                if (pickedMember)
                                  void moveMember(
                                    pickedMember,
                                    work.work_slot_id,
                                  );
                                else setSelectedWorkId(work.work_slot_id);
                              }}
                              onKeyDown={(event) => {
                                if (
                                  event.key === "Enter" ||
                                  event.key === " "
                                ) {
                                  event.preventDefault();
                                  if (pickedMember)
                                    void moveMember(
                                      pickedMember,
                                      work.work_slot_id,
                                    );
                                  else setSelectedWorkId(work.work_slot_id);
                                }
                              }}
                              onDragOver={(event) => {
                                if (!draggedMember) return;
                                event.preventDefault();
                                setDropTarget(targetKey);
                              }}
                              onDragLeave={() => setDropTarget(null)}
                              onDrop={(event) => {
                                event.preventDefault();
                                drop(work.work_slot_id);
                              }}
                            >
                              <div className="shift-compact-cell">
                                <div className="shift-compact-meta">
                                  <span className="cell-count">
                                    {here.length}/{work.required_members}人
                                  </span>
                                  {issues.length > 0 && (
                                    <span
                                      className="shift-warning-icon"
                                      title={issues.join(" / ")}
                                      aria-label={issues.join(" / ")}
                                    >
                                      <AlertTriangle size={15} />
                                    </span>
                                  )}
                                </div>
                                <div className="shift-compact-people">
                                  {here.map((a) => {
                                    const member = memberById.get(a.member_id);
                                    const outside = !available.has(
                                      `${a.member_id}:${slot.time_slot_id}`,
                                    );
                                    const person: PickedMember = {
                                      memberId: a.member_id,
                                      timeSlotId: slot.time_slot_id,
                                      fromWorkSlotId: work.work_slot_id,
                                    };
                                    const selected =
                                      pickedMember?.memberId ===
                                        person.memberId &&
                                      pickedMember.timeSlotId ===
                                        person.timeSlotId &&
                                      pickedMember.fromWorkSlotId ===
                                        person.fromWorkSlotId;
                                    return (
                                      <button
                                        type="button"
                                        draggable
                                        key={a.member_id}
                                        className={`person-chip draggable-chip ${member?.role === "LEADER" ? "person-leader" : ""} ${outside ? "person-outside" : ""} ${selected ? "picked" : ""}`}
                                        aria-pressed={selected}
                                        title={
                                          outside
                                            ? "希望外の配置"
                                            : "勤務希望あり"
                                        }
                                        onClick={(event) => {
                                          event.stopPropagation();
                                          pick(person);
                                        }}
                                        onDragStart={(event) => {
                                          event.dataTransfer.effectAllowed =
                                            "move";
                                          event.dataTransfer.setData(
                                            "text/plain",
                                            String(a.member_id),
                                          );
                                          setDraggedMember(person);
                                        }}
                                        onDragEnd={() => {
                                          setDraggedMember(null);
                                          setDropTarget(null);
                                        }}
                                      >
                                        {member?.role === "LEADER" && (
                                          <span aria-label="リーダー">★</span>
                                        )}
                                        {member?.name || "不明"}
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            </td>
                          );
                        })}
                        <td
                          className={`reserve-col reserve-cell ${dropTarget === reserveKey ? "drop-active" : ""}`}
                          tabIndex={0}
                          aria-label={`${displayTime(slot.start_time)} 控え ${reserve.length}人`}
                          onClick={() => {
                            if (pickedMember)
                              void moveMember(pickedMember, null);
                          }}
                          onKeyDown={(event) => {
                            if (
                              (event.key === "Enter" || event.key === " ") &&
                              pickedMember
                            ) {
                              event.preventDefault();
                              void moveMember(pickedMember, null);
                            }
                          }}
                          onDragOver={(event) => {
                            if (!draggedMember) return;
                            event.preventDefault();
                            setDropTarget(reserveKey);
                          }}
                          onDragLeave={() => setDropTarget(null)}
                          onDrop={(event) => {
                            event.preventDefault();
                            drop(null);
                          }}
                        >
                          <div className="shift-compact-meta">
                            <span className="reserve-count">
                              {reserve.length}人
                            </span>
                          </div>
                          <div className="reserve-people">
                            {reserve.map((member) => {
                              const person: PickedMember = {
                                memberId: member.member_id,
                                timeSlotId: slot.time_slot_id,
                                fromWorkSlotId: null,
                              };
                              const isAvailable = available.has(
                                `${member.member_id}:${slot.time_slot_id}`,
                              );
                              const selected =
                                pickedMember?.memberId === person.memberId &&
                                pickedMember.timeSlotId === person.timeSlotId &&
                                pickedMember.fromWorkSlotId === null;
                              return (
                                <button
                                  type="button"
                                  draggable
                                  key={member.member_id}
                                  className={`person-chip draggable-chip ${member.role === "LEADER" ? "person-leader" : ""} ${!isAvailable ? "person-outside" : ""} ${selected ? "picked" : ""}`}
                                  aria-pressed={selected}
                                  title={
                                    isAvailable
                                      ? "勤務希望あり"
                                      : "勤務希望なし"
                                  }
                                  onClick={(event) => {
                                    event.stopPropagation();
                                    pick(person);
                                  }}
                                  onDragStart={(event) => {
                                    event.dataTransfer.effectAllowed = "move";
                                    event.dataTransfer.setData(
                                      "text/plain",
                                      String(member.member_id),
                                    );
                                    setDraggedMember(person);
                                  }}
                                  onDragEnd={() => {
                                    setDraggedMember(null);
                                    setDropTarget(null);
                                  }}
                                >
                                  {member.role === "LEADER" && (
                                    <span aria-label="リーダー">★</span>
                                  )}
                                  {member.name}
                                </button>
                              );
                            })}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
          {selectedWork && selectedSlot && selectedDepartment && (
            <>
              <div
                className="shift-detail-scrim"
                onClick={() => setSelectedWorkId(null)}
              />
              <aside className="shift-detail-panel" aria-label="詳細設定">
                <div className="shift-detail-heading">
                  <div>
                    <h2>{selectedDepartment.name}</h2>
                    <span>
                      {formatDate(day.date)}{" "}
                      {displayTime(selectedSlot.start_time)}–
                      {toTime(
                        toMinutes(selectedSlot.start_time) +
                          recruitment.slot_minutes,
                      )}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="icon-button"
                    aria-label="詳細を閉じる"
                    onClick={() => setSelectedWorkId(null)}
                  >
                    <X size={18} />
                  </button>
                </div>
                <div className="shift-detail-body">
                  <div className="shift-detail-counts">
                    <span>
                      配置{" "}
                      <strong>
                        {
                          assignments.filter(
                            (a) => a.work_slot_id === selectedWork.work_slot_id,
                          ).length
                        }
                      </strong>
                      人
                    </span>
                    <span>
                      リーダー{" "}
                      <strong>
                        {
                          assignments.filter(
                            (a) =>
                              a.work_slot_id === selectedWork.work_slot_id &&
                              memberById.get(a.member_id)?.role === "LEADER",
                          ).length
                        }
                      </strong>
                      人
                    </span>
                  </div>
                  <div className="shift-detail-fields">
                    <Field label="必要人数">
                      <input
                        className="input"
                        type="number"
                        min="0"
                        max="99"
                        value={selectedWork.required_members}
                        onChange={(e) =>
                          updateRequirement(
                            selectedWork,
                            "required_members",
                            Number(e.target.value),
                          )
                        }
                      />
                    </Field>
                    <Field label="必要リーダー数">
                      <input
                        className="input"
                        type="number"
                        min="0"
                        max={selectedWork.required_members}
                        value={selectedWork.required_leaders}
                        onChange={(e) =>
                          updateRequirement(
                            selectedWork,
                            "required_leaders",
                            Number(e.target.value),
                          )
                        }
                      />
                    </Field>
                  </div>
                  <section>
                    <h3>配置中</h3>
                    <div className="shift-detail-names">
                      {assignments
                        .filter(
                          (a) => a.work_slot_id === selectedWork.work_slot_id,
                        )
                        .map((a) => (
                          <span key={a.member_id}>
                            {memberById.get(a.member_id)?.role === "LEADER"
                              ? "★"
                              : ""}
                            {memberById.get(a.member_id)?.name || "不明"}
                          </span>
                        ))}
                    </div>
                  </section>
                  <section>
                    <h3>勤務希望者</h3>
                    <div className="shift-detail-names">
                      {members
                        .filter((m) =>
                          available.has(
                            `${m.member_id}:${selectedSlot.time_slot_id}`,
                          ),
                        )
                        .map((m) => (
                          <span key={m.member_id}>
                            {m.role === "LEADER" ? "★" : ""}
                            {m.name}
                          </span>
                        ))}
                    </div>
                  </section>
                  {issuesFor(selectedWork).length > 0 && (
                    <section className="shift-detail-issues">
                      <h3>警告</h3>
                      {issuesFor(selectedWork).map((issue) => (
                        <p key={issue}>
                          <AlertTriangle size={15} />
                          {issue}
                        </p>
                      ))}
                    </section>
                  )}
                </div>
              </aside>
            </>
          )}
        </div>
      )}
      {roleEditorOpen && (
        <div
          className="modal-backdrop"
          onMouseDown={() => setRoleEditorOpen(false)}
        >
          <div
            className="modal assignment-modal"
            role="dialog"
            aria-modal="true"
            aria-label="リーダー設定"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="flex-between">
              <h2>リーダー設定</h2>
              <button
                className="icon-button"
                aria-label="閉じる"
                onClick={() => setRoleEditorOpen(false)}
              >
                <X size={20} />
              </button>
            </div>
            <div className="leader-list">
              {members.map((member) => (
                <div className="leader-row" key={member.member_id}>
                  <span>
                    <strong>{member.name}</strong>
                    <small>
                      {
                        data.departments.find(
                          (d) => d.department_id === member.department_id,
                        )?.name
                      }
                    </small>
                  </span>
                  <button
                    type="button"
                    className={`leader-toggle ${member.role === "LEADER" ? "active" : ""}`}
                    aria-pressed={member.role === "LEADER"}
                    onClick={() => void toggleRole(member)}
                  >
                    <Crown size={17} />
                    {member.role === "LEADER" ? "リーダー" : "一般"}
                  </button>
                </div>
              ))}
            </div>
            <Button
              className="full-width"
              onClick={() => setRoleEditorOpen(false)}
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
                おすすめシフトのプレビューは未保存です。公開されるのは保存済みの配置です。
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
                    async () => {
                      await shiftService.publish(recruitmentId);
                      return true;
                    },
                    "シフトを公開しました。",
                  ).then((published) => {
                    if (published) setPublishConfirm(false);
                  })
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
