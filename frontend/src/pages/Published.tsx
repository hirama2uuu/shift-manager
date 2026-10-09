import { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CalendarDays,
  Clock3,
  UserRound,
  UsersRound,
} from "lucide-react";
import { useApp } from "../AppContext";
import { Badge, Card, Empty, Select } from "../components/UI";
import {
  displayTime,
  formatDate,
  slotsForDay,
  toMinutes,
  toTime,
} from "../utils";

export function Published() {
  const { id } = useParams();
  const { data } = useApp();
  const recruitmentId = Number(id);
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
  const [dayId, setDayId] = useState<number>(0);
  const [deptId, setDeptId] = useState("all");
  const [memberId, setMemberId] = useState("all");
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
  const selectedDay = days.find((d) => d.day_id === dayId) || days[0];
  const slots = selectedDay ? slotsForDay(selectedDay, data.timeSlots) : [];
  const departments = data.departments.filter(
    (d) =>
      d.recruitment_id === recruitmentId &&
      (deptId === "all" || String(d.department_id) === deptId),
  );
  const members = data.members.filter(
    (m) => m.recruitment_id === recruitmentId,
  );
  const assignments = data.assignments.filter(
    (a) => a.recruitment_id === recruitmentId,
  );
  const chosenMember = members.find((m) => String(m.member_id) === memberId);
  const memberAssignments = chosenMember
    ? assignments.filter(
        (a) =>
          a.member_id === chosenMember.member_id &&
          slots.some((s) => s.time_slot_id === a.time_slot_id),
      )
    : [];
  return (
    <div className="page-container published-page">
      <Link to="/recruitments" className="back-link">
        <ArrowLeft size={16} />
        募集一覧へ戻る
      </Link>
      <div className="page-heading">
        <div>
          <div className="section-kicker">PUBLISHED SHIFT</div>
          <h1>{recruitment.name}</h1>
          <p>公開されたシフトを確認できます。</p>
        </div>
        <Badge status="PUBLISHED" />
      </div>
      <Card className="published-toolbar">
        <div className="toolbar-controls">
          <label className="field">
            <span className="field-label">開催日</span>
            <Select
              value={selectedDay?.day_id || ""}
              onChange={(e) => setDayId(Number(e.target.value))}
            >
              {days.map((d) => (
                <option key={d.day_id} value={d.day_id}>
                  {formatDate(d.date)}
                </option>
              ))}
            </Select>
          </label>
          <label className="field">
            <span className="field-label">部署</span>
            <Select value={deptId} onChange={(e) => setDeptId(e.target.value)}>
              <option value="all">すべての部署</option>
              {data.departments
                .filter((d) => d.recruitment_id === recruitmentId)
                .map((d) => (
                  <option key={d.department_id} value={d.department_id}>
                    {d.name}
                  </option>
                ))}
            </Select>
          </label>
          <label className="field">
            <span className="field-label">メンバー</span>
            <Select
              value={memberId}
              onChange={(e) => setMemberId(e.target.value)}
            >
              <option value="all">全メンバー</option>
              {members.map((m) => (
                <option key={m.member_id} value={m.member_id}>
                  {m.name}
                </option>
              ))}
            </Select>
          </label>
        </div>
      </Card>
      {chosenMember && (
        <Card className="personal-summary">
          <div className="personal-heading">
            <div className="feature-icon violet">
              <UserRound size={21} />
            </div>
            <div>
              <h2>{chosenMember.name}さんの勤務時間</h2>
              <p>
                {selectedDay ? formatDate(selectedDay.date) : ""} ·{" "}
                {memberAssignments.length}枠
              </p>
            </div>
          </div>
          {memberAssignments.length ? (
            <div className="personal-slots">
              {memberAssignments
                .sort(
                  (a, b) =>
                    toMinutes(
                      data.timeSlots.find(
                        (s) => s.time_slot_id === a.time_slot_id,
                      )?.start_time || "00:00",
                    ) -
                    toMinutes(
                      data.timeSlots.find(
                        (s) => s.time_slot_id === b.time_slot_id,
                      )?.start_time || "00:00",
                    ),
                )
                .map((a) => {
                  const slot = data.timeSlots.find(
                    (s) => s.time_slot_id === a.time_slot_id,
                  )!;
                  const work = data.workSlots.find(
                    (w) => w.work_slot_id === a.work_slot_id,
                  )!;
                  const dept = data.departments.find(
                    (d) => d.department_id === work.department_id,
                  );
                  return (
                    <span key={a.work_slot_id} className="personal-chip">
                      <Clock3 size={14} />
                      {displayTime(slot.start_time)}–
                      {toTime(
                        toMinutes(slot.start_time) + recruitment.slot_minutes,
                      )}{" "}
                      · {dept?.name}
                    </span>
                  );
                })}
            </div>
          ) : (
            <p className="muted">この日の勤務はありません。</p>
          )}
        </Card>
      )}
      <div className="section-row">
        <div>
          <h2>
            {selectedDay ? formatDate(selectedDay.date) : "開催日"} のシフト
          </h2>
          <p>部署ごとの担当メンバーを確認できます。</p>
        </div>
      </div>
      {slots.length ? (
        <div className="published-grid">
          <div className="published-table-wrap">
            <table className="published-table">
              <thead>
                <tr>
                  <th>時間</th>
                  {departments.map((d) => (
                    <th key={d.department_id}>{d.name}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {slots.map((slot) => (
                  <tr key={slot.time_slot_id}>
                    <th>
                      {displayTime(slot.start_time)}
                      <small>
                        {toTime(
                          toMinutes(slot.start_time) + recruitment.slot_minutes,
                        )}
                      </small>
                    </th>
                    {departments.map((dept) => {
                      const work = data.workSlots.find(
                        (w) =>
                          w.time_slot_id === slot.time_slot_id &&
                          w.department_id === dept.department_id,
                      );
                      const here = assignments.filter(
                        (a) =>
                          a.work_slot_id === work?.work_slot_id &&
                          (memberId === "all" ||
                            String(a.member_id) === memberId),
                      );
                      return (
                        <td key={dept.department_id}>
                          {here.length ? (
                            <div className="published-people">
                              {here.map((a) => {
                                const member = members.find(
                                  (m) => m.member_id === a.member_id,
                                );
                                return (
                                  <span
                                    className="published-person"
                                    key={a.member_id}
                                  >
                                    {member?.name}
                                    {member?.role === "LEADER" && <b>L</b>}
                                  </span>
                                );
                              })}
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
      ) : (
        <Empty icon={<UsersRound />} title="シフトがありません" />
      )}
    </div>
  );
}
