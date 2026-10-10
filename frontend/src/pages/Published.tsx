import { useMemo, useState, type CSSProperties } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, CalendarDays, UserRound, UsersRound } from "lucide-react";
import { useApp } from "../AppContext";
import { Badge, Card, Empty, Select } from "../components/UI";
import type { Department, Member } from "../types";
import {
  displayTime,
  formatDate,
  slotsForDay,
  toMinutes,
  toTime,
} from "../utils";

type ShiftView = "overall" | "personal";

const departmentPalette = [
  { surface: "#e6f7f5", fill: "#7fd9d2", border: "#54bbb4", ink: "#155f64" },
  { surface: "#e7f4fd", fill: "#97cdf3", border: "#70b6e8", ink: "#285f85" },
  { surface: "#e4f4f5", fill: "#75c4c9", border: "#4da6ad", ink: "#185d66" },
  { surface: "#edf5fc", fill: "#a9d4ef", border: "#79b4d9", ink: "#315f7e" },
  { surface: "#e8f6f1", fill: "#9bd8bf", border: "#6fbb9d", ink: "#286851" },
  { surface: "#eaf2fb", fill: "#a8c8ed", border: "#7ba8dc", ink: "#365c89" },
];

function departmentStyle(index: number): CSSProperties {
  const color =
    departmentPalette[index] ||
    (() => {
      const hue = (170 + index * 137) % 360;
      return {
        surface: "hsl(" + hue + " 55% 94%)",
        fill: "hsl(" + hue + " 55% 78%)",
        border: "hsl(" + hue + " 45% 65%)",
        ink: "hsl(" + hue + " 55% 28%)",
      };
    })();
  return {
    "--dept-surface": color.surface,
    "--dept-fill": color.fill,
    "--dept-border": color.border,
    "--dept-ink": color.ink,
  } as CSSProperties;
}

function memberOrder(a: Member, b: Member): number {
  if (a.role !== b.role) return a.role === "LEADER" ? -1 : 1;
  return a.name.localeCompare(b.name, "ja") || a.member_id - b.member_id;
}

function contiguousRuns(
  indexes: number[],
): { start: number; length: number }[] {
  const ordered = [...new Set(indexes)].sort((a, b) => a - b);
  const runs: { start: number; length: number }[] = [];
  for (const index of ordered) {
    const last = runs[runs.length - 1];
    if (last && last.start + last.length === index) last.length += 1;
    else runs.push({ start: index, length: 1 });
  }
  return runs;
}

export function Published() {
  const { id } = useParams();
  const recruitmentId = Number(id);
  const { data } = useApp();
  const [view, setView] = useState<ShiftView>("overall");
  const [dayId, setDayId] = useState(0);
  const [mobileDepartmentId, setMobileDepartmentId] = useState(0);
  const [memberId, setMemberId] = useState(0);
  const days = useMemo(
    () =>
      data?.days
        .filter((day) => day.recruitment_id === recruitmentId)
        .sort((a, b) => a.date.localeCompare(b.date)) || [],
    [data, recruitmentId],
  );

  const recruitment = data?.recruitments.find(
    (item) => item.recruitment_id === recruitmentId,
  );
  if (!data || !recruitment)
    return <div className="page-container">募集が見つかりません。</div>;
  if (recruitment.status !== "PUBLISHED")
    return (
      <div className="page-container narrow">
        <Link to="/recruitments" className="back-link">
          <ArrowLeft size={16} />
          募集一覧へ
        </Link>
        <Empty
          icon={<CalendarDays />}
          title="シフトはまだ公開されていません"
          detail="管理者の公開後に閲覧できます。"
        />
      </div>
    );

  const departments = data.departments.filter(
    (item) => item.recruitment_id === recruitmentId,
  );
  const departmentIndex = new Map(
    departments.map((department, index) => [department.department_id, index]),
  );
  const members = data.members
    .filter((item) => item.recruitment_id === recruitmentId)
    .sort(
      (a, b) => a.name.localeCompare(b.name, "ja") || a.member_id - b.member_id,
    );
  const memberById = new Map(
    members.map((member) => [member.member_id, member]),
  );
  const workById = new Map(
    data.workSlots
      .filter((work) => work.recruitment_id === recruitmentId)
      .map((work) => [work.work_slot_id, work]),
  );
  const workBySlotAndDepartment = new Map(
    [...workById.values()].map((work) => [
      String(work.time_slot_id) + ":" + String(work.department_id),
      work,
    ]),
  );
  const assignedByWork = new Map<number, Member[]>();
  const assignments = data.assignments.filter(
    (item) => item.recruitment_id === recruitmentId,
  );
  for (const assignment of assignments) {
    if (!workById.has(assignment.work_slot_id)) continue;
    const member = memberById.get(assignment.member_id);
    if (!member) continue;
    const current = assignedByWork.get(assignment.work_slot_id) || [];
    if (!current.some((item) => item.member_id === member.member_id))
      current.push(member);
    assignedByWork.set(assignment.work_slot_id, current);
  }
  const selectedDay = days.find((day) => day.day_id === dayId) || days[0];
  const selectedSlots = selectedDay
    ? slotsForDay(selectedDay, data.timeSlots)
    : [];
  const mobileDepartment =
    departments.find(
      (department) => department.department_id === mobileDepartmentId,
    ) || departments[0];
  const selectedMember =
    members.find((member) => member.member_id === memberId) || members[0];

  const renderOverallTable = (shownDepartments: Department[], mode: string) => (
    <div
      className={
        "published-grid published-grid-" +
        mode +
        (shownDepartments.length > 4 ? " has-overflow" : "")
      }
    >
      <div className="published-table-wrap">
        <table
          className="published-table"
          aria-label={
            (selectedDay ? formatDate(selectedDay.date) : "開催日") +
            "の全体シフト"
          }
          style={
            { "--department-count": shownDepartments.length } as CSSProperties
          }
        >
          <thead>
            <tr>
              <th scope="col" className="published-time-column">
                時間
              </th>
              {shownDepartments.map((department) => (
                <th
                  scope="col"
                  key={department.department_id}
                  className="published-department-heading"
                  style={departmentStyle(
                    departmentIndex.get(department.department_id) || 0,
                  )}
                >
                  <span>{department.name}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {selectedSlots.map((slot) => (
              <tr key={slot.time_slot_id}>
                <th scope="row" className="published-time-column">
                  {displayTime(slot.start_time)}
                  <small>
                    {toTime(
                      toMinutes(slot.start_time) + recruitment.slot_minutes,
                    )}
                  </small>
                </th>
                {shownDepartments.map((department) => {
                  const work = workBySlotAndDepartment.get(
                    String(slot.time_slot_id) +
                      ":" +
                      String(department.department_id),
                  );
                  const assigned = [
                    ...(assignedByWork.get(work?.work_slot_id || -1) || []),
                  ].sort(memberOrder);
                  return (
                    <td
                      key={department.department_id}
                      className="published-department-cell"
                      style={departmentStyle(
                        departmentIndex.get(department.department_id) || 0,
                      )}
                    >
                      {assigned.length ? (
                        <div className="published-people">
                          {assigned.map((member) => (
                            <span
                              className="published-person"
                              key={member.member_id}
                            >
                              {member.role === "LEADER" && (
                                <span aria-label="リーダー">★</span>
                              )}
                              {member.name}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="published-empty">—</span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  return (
    <div className="page-container published-page">
      <Link to="/recruitments" className="back-link">
        <ArrowLeft size={16} />
        募集一覧へ
      </Link>
      <div className="page-heading">
        <h1>{recruitment.name}</h1>
        <Badge status="PUBLISHED" />
      </div>
      <div
        className="published-view-tabs"
        role="tablist"
        aria-label="シフトの表示"
      >
        <button
          type="button"
          role="tab"
          aria-selected={view === "overall"}
          className={view === "overall" ? "active" : ""}
          onClick={() => setView("overall")}
        >
          <UsersRound size={17} /> 全体シフト
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={view === "personal"}
          className={view === "personal" ? "active" : ""}
          onClick={() => setView("personal")}
        >
          <UserRound size={17} /> 個人シフト
        </button>
      </div>

      {view === "overall" ? (
        <>
          <Card className="published-toolbar">
            <label className="field">
              <span className="field-label">開催日</span>
              <Select
                value={selectedDay?.day_id || ""}
                onChange={(event) => setDayId(Number(event.target.value))}
              >
                {days.map((day) => (
                  <option key={day.day_id} value={day.day_id}>
                    {formatDate(day.date)}
                  </option>
                ))}
              </Select>
            </label>
            <label className="field published-mobile-department">
              <span className="field-label">部署</span>
              <Select
                value={mobileDepartment?.department_id || ""}
                onChange={(event) =>
                  setMobileDepartmentId(Number(event.target.value))
                }
              >
                {departments.map((department) => (
                  <option
                    key={department.department_id}
                    value={department.department_id}
                  >
                    {department.name}
                  </option>
                ))}
              </Select>
            </label>
          </Card>
          {selectedDay && selectedSlots.length && departments.length ? (
            <>
              {renderOverallTable(departments, "desktop")}
              {mobileDepartment &&
                renderOverallTable([mobileDepartment], "mobile")}
            </>
          ) : (
            <Empty icon={<UsersRound />} title="シフトがありません" />
          )}
        </>
      ) : (
        <>
          <Card className="published-toolbar">
            <label className="field">
              <span className="field-label">メンバー</span>
              <Select
                value={selectedMember?.member_id || ""}
                onChange={(event) => setMemberId(Number(event.target.value))}
              >
                {members.map((member) => {
                  const department = departments.find(
                    (item) => item.department_id === member.department_id,
                  );
                  return (
                    <option key={member.member_id} value={member.member_id}>
                      {member.name} · {department?.name || "部署未設定"} #
                      {member.member_id}
                    </option>
                  );
                })}
              </Select>
            </label>
          </Card>
          {selectedMember ? (
            <div className="personal-shift">
              <h2>{selectedMember.name}</h2>
              {days.map((day) => {
                const slots = slotsForDay(day, data.timeSlots);
                const indexBySlot = new Map(
                  slots.map((slot, index) => [slot.time_slot_id, index]),
                );
                const assignedIndexes = new Map<number, number[]>();
                for (const assignment of assignments) {
                  if (assignment.member_id !== selectedMember.member_id)
                    continue;
                  const work = workById.get(assignment.work_slot_id);
                  const index = indexBySlot.get(assignment.time_slot_id);
                  if (!work || index === undefined) continue;
                  const indexes = assignedIndexes.get(work.department_id) || [];
                  indexes.push(index);
                  assignedIndexes.set(work.department_id, indexes);
                }
                const activeDepartments = departments.filter((department) =>
                  assignedIndexes.has(department.department_id),
                );
                const tickStep = Math.max(1, Math.ceil(slots.length / 7));
                return (
                  <Card className="personal-day" key={day.day_id}>
                    <div className="personal-day-heading">
                      <h3>{formatDate(day.date)}</h3>
                      <span>
                        {displayTime(day.start_time)}–
                        {displayTime(day.end_time)}
                      </span>
                    </div>
                    {slots.length ? (
                      <div className="personal-timeline-scroll">
                        <div
                          className="personal-timeline"
                          style={
                            {
                              minWidth: Math.max(580, slots.length * 38),
                              "--slot-count": slots.length,
                            } as CSSProperties
                          }
                        >
                          <div className="personal-time-axis">
                            {slots.map((slot, index) =>
                              index % tickStep === 0 ? (
                                <span
                                  key={slot.time_slot_id}
                                  style={{
                                    left: (index / slots.length) * 100 + "%",
                                  }}
                                >
                                  {displayTime(slot.start_time)}
                                </span>
                              ) : null,
                            )}
                            <span className="personal-axis-end">
                              {displayTime(day.end_time)}
                            </span>
                          </div>
                          {(activeDepartments.length
                            ? activeDepartments
                            : [null]
                          ).map((department) => (
                            <div
                              className="personal-lane"
                              key={department?.department_id || "empty"}
                              style={
                                department
                                  ? departmentStyle(
                                      departmentIndex.get(
                                        department.department_id,
                                      ) || 0,
                                    )
                                  : undefined
                              }
                            >
                              <span className="personal-lane-label">
                                {department?.name || "勤務なし"}
                              </span>
                              <div className="personal-track">
                                {department &&
                                  contiguousRuns(
                                    assignedIndexes.get(
                                      department.department_id,
                                    ) || [],
                                  ).map((run) => {
                                    const start = slots[run.start].start_time;
                                    const end = toTime(
                                      toMinutes(
                                        slots[run.start + run.length - 1]
                                          .start_time,
                                      ) + recruitment.slot_minutes,
                                    );
                                    return (
                                      <span
                                        key={run.start}
                                        className="personal-bar"
                                        style={{
                                          left:
                                            (run.start / slots.length) * 100 +
                                            "%",
                                          width:
                                            (run.length / slots.length) * 100 +
                                            "%",
                                        }}
                                        title={
                                          department.name +
                                          " " +
                                          displayTime(start) +
                                          "–" +
                                          end
                                        }
                                      >
                                        {displayTime(start)}–{end}
                                      </span>
                                    );
                                  })}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <p className="muted">時間枠がありません。</p>
                    )}
                  </Card>
                );
              })}
            </div>
          ) : (
            <Empty icon={<UserRound />} title="メンバーがいません" />
          )}
        </>
      )}
    </div>
  );
}
