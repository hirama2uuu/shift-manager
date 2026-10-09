import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CalendarDays,
  Check,
  ChevronRight,
  Clock3,
  Heart,
  Info,
  Send,
  UserRound,
} from "lucide-react";
import { useApp } from "../AppContext";
import { shiftService } from "../services";
import { Badge, Button, Card, Empty, Select } from "../components/UI";
import {
  displayTime,
  formatDate,
  formatDateTime,
  slotsForDay,
  toMinutes,
  toTime,
} from "../utils";
import type { TimeSlot } from "../types";

export function AvailabilityPage() {
  const { id } = useParams();
  const { data, run } = useApp();
  const recruitmentId = Number(id);
  const recruitment = data?.recruitments.find(
    (r) => r.recruitment_id === recruitmentId,
  );
  const members = useMemo(
    () => data?.members.filter((m) => m.recruitment_id === recruitmentId) || [],
    [data, recruitmentId],
  );
  const [memberId, setMemberId] = useState<number>(0);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [coworkers, setCoworkers] = useState<Set<number>>(new Set());
  const [dayId, setDayId] = useState<number>(0);
  const [dirty, setDirty] = useState(false);
  useEffect(() => {
    if (members.length && !members.some((m) => m.member_id === memberId))
      setMemberId(members[0].member_id);
  }, [members, memberId]);
  useEffect(() => {
    if (!data || !memberId) return;
    setSelected(
      new Set(
        data.availabilities
          .filter((a) => a.member_id === memberId)
          .map((a) => a.time_slot_id),
      ),
    );
    setCoworkers(
      new Set(
        data.preferredCoworkers
          .filter((p) => p.member_id === memberId)
          .map((p) => p.preferred_member_id),
      ),
    );
    setDirty(false);
  }, [data, memberId]);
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
  if (!data || !recruitment)
    return <div className="page-container">募集が見つかりません。</div>;
  const day = days.find((d) => d.day_id === dayId);
  const slots = day ? slotsForDay(day, data.timeSlots) : [];
  const canSubmit =
    recruitment.status === "OPEN" &&
    new Date(recruitment.deadline).getTime() >= Date.now();
  const toggle = (ids: number[]) => {
    const next = new Set(selected);
    if (ids.length === 2 && recruitment.slot_minutes === 30) {
      const [a, b] = ids;
      const state =
        next.has(a) && next.has(b) ? 1 : next.has(a) ? 2 : next.has(b) ? 3 : 0;
      next.delete(a);
      next.delete(b);
      if (state === 0) {
        next.add(a);
        next.add(b);
      }
      if (state === 1) next.add(a);
      if (state === 2) next.add(b);
    } else for (const id of ids) next.has(id) ? next.delete(id) : next.add(id);
    setSelected(next);
    setDirty(true);
  };
  const blocks: TimeSlot[][] = [];
  if (recruitment.slot_minutes === 30) {
    for (let i = 0; i < slots.length; i++) {
      const current = slots[i],
        next = slots[i + 1];
      if (
        next &&
        toMinutes(next.start_time) === toMinutes(current.start_time) + 30 &&
        toMinutes(current.start_time) % 60 === 0
      ) {
        blocks.push([current, next]);
        i++;
      } else blocks.push([current]);
    }
  } else for (const slot of slots) blocks.push([slot]);
  const count = data.timeSlots.filter(
    (s) => s.recruitment_id === recruitmentId && selected.has(s.time_slot_id),
  ).length;
  const submit = async () => {
    const saved = await run(
      () =>
        shiftService.submitAvailability(recruitmentId, {
          member_id: memberId,
          time_slot_ids: [...selected],
          preferred_member_ids: [...coworkers],
        }),
      "勤務希望を保存しました。",
    );
    if (saved !== undefined) setDirty(false);
  };
  return (
    <div className="page-container availability-page">
      <Link to="/recruitments" className="back-link">
        <ArrowLeft size={16} />
        募集一覧へ戻る
      </Link>
      <div className="page-heading">
        <div>
          <div className="section-kicker">AVAILABILITY</div>
          <h1>勤務希望を提出</h1>
          <p>勤務できる時間をタップして選んでください。</p>
        </div>
        <Badge status={recruitment.status} />
      </div>
      <div className="availability-layout">
        <div className="availability-main">
          <Card className="availability-intro">
            <div className="flex-between">
              <div>
                <h2>{recruitment.name}</h2>
                <p>{recruitment.description}</p>
              </div>
              <div className="intro-icon">
                <CalendarDays size={24} />
              </div>
            </div>
            <div className="deadline-line">
              <Clock3 size={16} />
              提出締切：{formatDateTime(recruitment.deadline)}
            </div>
          </Card>
          {!canSubmit && (
            <div className="warning-strip">
              <Info size={18} />
              この募集の希望提出は締め切られています。保存はできません。
            </div>
          )}
          <Card className="availability-picker">
            <div className="picker-heading">
              <span className="section-number">01</span>
              <div>
                <h2>あなたを選択</h2>
                <p>登録済みメンバーから名前を選んでください。</p>
              </div>
            </div>
            {members.length ? (
              <Select
                value={memberId}
                onChange={(e) => setMemberId(Number(e.target.value))}
                className="member-select"
              >
                {members.map((m) => (
                  <option key={m.member_id} value={m.member_id}>
                    {m.name}（
                    {
                      data.departments.find(
                        (d) => d.department_id === m.department_id,
                      )?.name
                    }
                    ）
                  </option>
                ))}
              </Select>
            ) : (
              <Empty
                icon={<UserRound />}
                title="メンバーが登録されていません"
                detail="管理者に登録を依頼してください。"
              />
            )}
          </Card>
          <Card className="availability-timeline">
            <div className="picker-heading">
              <span className="section-number">02</span>
              <div>
                <h2>勤務できる時間</h2>
                <p>
                  {recruitment.slot_minutes === 30
                    ? "1時間のブロックをタップして時間帯を切り替えます。"
                    : `${recruitment.slot_minutes}分ごとにタップして選択します。`}
                </p>
              </div>
            </div>
            <div className="day-tabs" role="tablist">
              {days.map((d) => (
                <button
                  key={d.day_id}
                  className={dayId === d.day_id ? "day-tab active" : "day-tab"}
                  onClick={() => setDayId(d.day_id)}
                  role="tab"
                  aria-selected={dayId === d.day_id}
                >
                  {formatDate(d.date)}
                </button>
              ))}
            </div>
            {recruitment.slot_minutes === 30 && (
              <div className="cycle-help">
                <Info size={16} />
                タップ順：未選択 → 1時間全部 → 前半30分 → 後半30分 → 未選択
              </div>
            )}
            <div className="timeline-header">
              <span>時間帯</span>
              <span>勤務可能な時間</span>
            </div>
            <div className="timeline-list">
              {blocks.map((group) => {
                const first = group[0];
                const last = group[group.length - 1];
                const a = selected.has(first.time_slot_id),
                  b = group.length === 2 && selected.has(last.time_slot_id);
                const state =
                  group.length === 2
                    ? a && b
                      ? "full"
                      : a
                        ? "first"
                        : b
                          ? "second"
                          : "none"
                    : a
                      ? "full"
                      : "none";
                const end = toTime(
                  toMinutes(last.start_time) + recruitment.slot_minutes,
                );
                return (
                  <button
                    key={first.time_slot_id}
                    type="button"
                    disabled={!canSubmit || !members.length}
                    className={`time-block state-${state}`}
                    onClick={() => toggle(group.map((s) => s.time_slot_id))}
                    aria-label={`${displayTime(first.start_time)}から${end}、${state === "full" ? "全部選択" : state === "first" ? "前半を選択" : state === "second" ? "後半を選択" : "未選択"}`}
                  >
                    <span className="block-time">
                      {displayTime(first.start_time)}
                      <small>– {end}</small>
                    </span>
                    <span className="block-track">
                      <span className="block-half">
                        {(state === "full" || state === "first") && (
                          <Check size={16} />
                        )}
                        {group.length === 2 && <small>前半</small>}
                      </span>
                      {group.length === 2 && (
                        <span className="block-half">
                          {(state === "full" || state === "second") && (
                            <Check size={16} />
                          )}
                          <small>後半</small>
                        </span>
                      )}
                    </span>
                    <ChevronRight size={16} className="block-chevron" />
                  </button>
                );
              })}
            </div>
          </Card>
          <Card className="availability-coworkers">
            <div className="picker-heading">
              <span className="section-number">03</span>
              <div>
                <h2>一緒に働きたい人</h2>
                <p>任意で選択できます。配置の確約ではありません。</p>
              </div>
            </div>
            <div className="coworker-list">
              {members
                .filter((m) => m.member_id !== memberId)
                .map((m) => (
                  <label className="coworker-item" key={m.member_id}>
                    <input
                      type="checkbox"
                      disabled={!canSubmit}
                      checked={coworkers.has(m.member_id)}
                      onChange={() => {
                        const next = new Set(coworkers);
                        next.has(m.member_id)
                          ? next.delete(m.member_id)
                          : next.add(m.member_id);
                        setCoworkers(next);
                        setDirty(true);
                      }}
                    />
                    <span className="avatar avatar-1">
                      {m.name.slice(0, 1)}
                    </span>
                    <span>
                      {m.name}
                      <small>
                        {
                          data.departments.find(
                            (d) => d.department_id === m.department_id,
                          )?.name
                        }
                      </small>
                    </span>
                    <Heart
                      size={16}
                      className={coworkers.has(m.member_id) ? "heart-on" : ""}
                    />
                  </label>
                ))}
            </div>
          </Card>
        </div>
        <aside className="availability-aside">
          <Card className="summary-card">
            <h3>提出内容</h3>
            <div className="summary-stat">
              <span>選択中の時間枠</span>
              <strong>
                {count}
                <small>枠</small>
              </strong>
            </div>
            <div className="summary-stat">
              <span>希望する同僚</span>
              <strong>
                {coworkers.size}
                <small>人</small>
              </strong>
            </div>
            <div className="summary-divider" />
            <p>
              {dirty
                ? "変更はまだ保存されていません。"
                : "保存済みの希望を表示しています。"}
            </p>
            <Button
              onClick={() => void submit()}
              disabled={!members.length || !canSubmit}
              className="full-width"
            >
              <Send size={17} />
              希望を保存する
            </Button>
            <small>締切まで何度でも変更できます。</small>
          </Card>
        </aside>
      </div>
    </div>
  );
}
