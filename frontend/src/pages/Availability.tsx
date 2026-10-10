import { useEffect, useMemo, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import {
  CalendarDays,
  Check,
  ChevronRight,
  Clock3,
  Copy,
  Heart,
  Info,
  Link2,
  LockKeyhole,
  Send,
} from "lucide-react";
import { useApp } from "../AppContext";
import { Button, Card, Input, Select } from "../components/UI";
import { shiftService } from "../services";
import type { TimeSlot } from "../types";
import {
  displayTime,
  formatDate,
  formatDateTime,
  slotsForDay,
  toMinutes,
  toTime,
} from "../utils";

export function AvailabilityPage() {
  const { id } = useParams();
  const recruitmentId = Number(id);
  const { data, run } = useApp();
  const [params, setParams] = useSearchParams();
  const editToken = params.get("edit") || "";
  const [editState, setEditState] = useState<
    "new" | "loading" | "verified" | "invalid"
  >("new");
  const [editingMemberId, setEditingMemberId] = useState<number | null>(null);
  const [name, setName] = useState("");
  const [departmentId, setDepartmentId] = useState(0);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [coworkers, setCoworkers] = useState<Set<number>>(new Set());
  const [dayId, setDayId] = useState(0);
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState("");
  const [justSubmitted, setJustSubmitted] = useState(false);
  const [copied, setCopied] = useState(false);

  const recruitment = data?.recruitments.find(
    (item) => item.recruitment_id === recruitmentId,
  );
  const departments = useMemo(
    () =>
      data?.departments.filter(
        (item) => item.recruitment_id === recruitmentId,
      ) || [],
    [data, recruitmentId],
  );
  const members = useMemo(
    () =>
      data?.members.filter((item) => item.recruitment_id === recruitmentId) ||
      [],
    [data, recruitmentId],
  );
  const days = useMemo(
    () =>
      data?.days
        .filter((item) => item.recruitment_id === recruitmentId)
        .sort((a, b) => a.date.localeCompare(b.date)) || [],
    [data, recruitmentId],
  );

  useEffect(() => {
    if (days.length && !days.some((item) => item.day_id === dayId))
      setDayId(days[0].day_id);
  }, [days, dayId]);
  useEffect(() => {
    if (!editToken) {
      setEditState("new");
      setEditingMemberId(null);
      return;
    }
    let active = true;
    setEditState("loading");
    void shiftService
      .getParticipantSubmission(recruitmentId, editToken)
      .then((submission) => {
        if (!active) return;
        setEditingMemberId(submission.member.member_id);
        setName(submission.member.name);
        setDepartmentId(submission.member.department_id);
        setSelected(new Set(submission.time_slot_ids));
        setCoworkers(new Set(submission.preferred_member_ids));
        setDirty(false);
        setError("");
        setEditState("verified");
      })
      .catch(() => {
        if (active) setEditState("invalid");
      });
    return () => {
      active = false;
    };
  }, [recruitmentId, editToken]);

  if (!data || !recruitment)
    return <div className="page-container">募集が見つかりません。</div>;
  const day = days.find((item) => item.day_id === dayId);
  const slots = day ? slotsForDay(day, data.timeSlots) : [];
  const canSubmit =
    recruitment.status === "OPEN" &&
    new Date(recruitment.deadline).getTime() >= Date.now();
  const editUnavailable = !!editToken && editState !== "verified";
  const selectedCount = data.timeSlots.filter(
    (item) =>
      item.recruitment_id === recruitmentId && selected.has(item.time_slot_id),
  ).length;
  const privateLink = `${window.location.origin}/recruitments/${recruitmentId}/availability?edit=${encodeURIComponent(editToken)}`;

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
    } else
      for (const slotId of ids)
        next.has(slotId) ? next.delete(slotId) : next.add(slotId);
    setSelected(next);
    setDirty(true);
    setJustSubmitted(false);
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

  const submit = async () => {
    setError("");
    if (!name.trim()) return setError("名前を入力してください。");
    if (!departmentId) return setError("所属部署を選択してください。");
    if (!selectedCount) return setError("勤務できる時間を選択してください。");
    if (editUnavailable) return;
    const result = await run(
      () =>
        shiftService.submitParticipantAvailability(recruitmentId, {
          name,
          department_id: departmentId,
          time_slot_ids: [...selected],
          preferred_member_ids: [...coworkers],
          edit_token: editToken || undefined,
        }),
      editToken ? "勤務希望を更新しました。" : "勤務希望を提出しました。",
    );
    if (!result) return;
    setEditingMemberId(result.member.member_id);
    setDirty(false);
    setJustSubmitted(true);
    setCopied(false);
    if (!editToken) setParams({ edit: result.edit_token }, { replace: true });
  };

  const copyPrivateLink = async () => {
    try {
      await navigator.clipboard.writeText(privateLink);
      setCopied(true);
    } catch {
      setError("リンクを選択してコピーしてください。");
    }
  };

  return (
    <div className="page-container availability-page">
      <div className="availability-heading">
        <span className="availability-kicker">
          <Link2 size={15} /> 共有リンクからの勤務希望
        </span>
        <h1>勤務希望を入力</h1>
      </div>
      <div className="availability-layout">
        <div className="availability-main">
          <Card className="availability-intro">
            <div className="availability-intro-icon">
              <CalendarDays size={23} />
            </div>
            <div>
              <strong>{recruitment.name}</strong>
              <span>
                <Clock3 size={15} /> 締切 {formatDateTime(recruitment.deadline)}
              </span>
            </div>
          </Card>
          {!canSubmit && (
            <div className="warning-strip">
              <Info size={18} />
              受付は終了しています。
            </div>
          )}
          {editState === "invalid" && (
            <div className="warning-strip">
              <LockKeyhole size={18} /> 編集リンクが無効です。
              <button
                onClick={() => {
                  setParams({}, { replace: true });
                  setName("");
                  setDepartmentId(0);
                  setSelected(new Set());
                  setCoworkers(new Set());
                }}
              >
                新規提出に切り替える
              </button>
            </div>
          )}
          {editState === "verified" && editToken && (
            <Card className="edit-link-card">
              <div className="edit-link-icon">
                <Check size={22} />
              </div>
              <div className="edit-link-content">
                <strong>
                  {dirty
                    ? "変更が未保存です"
                    : justSubmitted
                      ? "提出しました"
                      : "編集用リンク"}
                </strong>
                <div className="edit-link-row">
                  <Input
                    value={privateLink}
                    readOnly
                    aria-label="編集用リンク"
                    onFocus={(event) => event.target.select()}
                  />
                  <Button
                    variant="secondary"
                    onClick={() => void copyPrivateLink()}
                  >
                    <Copy size={16} />
                    {copied ? "コピー済み" : "コピー"}
                  </Button>
                </div>
              </div>
            </Card>
          )}
          <Card className="availability-picker">
            <div className="picker-heading">
              <span className="section-number">01</span>
              <div>
                <h2>名前・所属部署</h2>
              </div>
            </div>
            <div className="participant-fields">
              <label className="field">
                <span className="field-label">名前</span>
                <Input
                  value={name}
                  maxLength={100}
                  placeholder="例：山田 花子"
                  autoComplete="name"
                  disabled={!canSubmit || editUnavailable}
                  onChange={(event) => {
                    setName(event.target.value);
                    setDirty(true);
                    setJustSubmitted(false);
                  }}
                />
              </label>
              <label className="field">
                <span className="field-label">所属部署</span>
                <Select
                  value={departmentId || ""}
                  disabled={!canSubmit || editUnavailable}
                  onChange={(event) => {
                    setDepartmentId(Number(event.target.value));
                    setDirty(true);
                    setJustSubmitted(false);
                  }}
                >
                  <option value="">部署を選択</option>
                  {departments.map((item) => (
                    <option key={item.department_id} value={item.department_id}>
                      {item.name}
                    </option>
                  ))}
                </Select>
              </label>
            </div>
          </Card>
          <Card className="availability-timeline">
            <div className="picker-heading">
              <span className="section-number">02</span>
              <div>
                <h2>勤務できる時間</h2>
              </div>
            </div>
            <div className="day-tabs" role="tablist">
              {days.map((item) => (
                <button
                  key={item.day_id}
                  className={
                    dayId === item.day_id ? "day-tab active" : "day-tab"
                  }
                  onClick={() => setDayId(item.day_id)}
                  role="tab"
                  aria-selected={dayId === item.day_id}
                >
                  {formatDate(item.date)}
                </button>
              ))}
            </div>
            {recruitment.slot_minutes === 30 && (
              <div className="cycle-help">
                <Info size={16} /> 未選択 → 全部 → 前半30分 → 後半30分
              </div>
            )}
            <div className="timeline-header">
              <span>時間</span>
              <span>選択中の時間帯</span>
            </div>
            <div className="timeline-list">
              {blocks.map((group) => {
                const first = group[0],
                  last = group[group.length - 1];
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
                    disabled={!canSubmit || editUnavailable}
                    className={`time-block state-${state}`}
                    onClick={() =>
                      toggle(group.map((item) => item.time_slot_id))
                    }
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
              </div>
            </div>
            <div className="coworker-list">
              {members
                .filter((item) => item.member_id !== editingMemberId)
                .map((item) => {
                  const department = departments.find(
                    (entry) => entry.department_id === item.department_id,
                  );
                  return (
                    <label className="coworker-item" key={item.member_id}>
                      <input
                        type="checkbox"
                        disabled={!canSubmit || editUnavailable}
                        checked={coworkers.has(item.member_id)}
                        onChange={() => {
                          const next = new Set(coworkers);
                          next.has(item.member_id)
                            ? next.delete(item.member_id)
                            : next.add(item.member_id);
                          setCoworkers(next);
                          setDirty(true);
                          setJustSubmitted(false);
                        }}
                      />
                      <span className="avatar avatar-1">
                        {item.name.slice(0, 1)}
                      </span>
                      <span>
                        {item.name}
                        <small>
                          {department?.name} · #{item.member_id}
                        </small>
                      </span>
                      <Heart
                        size={17}
                        className={
                          coworkers.has(item.member_id) ? "heart-on" : ""
                        }
                      />
                    </label>
                  );
                })}
            </div>
            {!members.filter((item) => item.member_id !== editingMemberId)
              .length && (
              <p className="muted small">ほかのメンバーはまだいません。</p>
            )}
          </Card>
        </div>
        <aside className="availability-aside">
          <Card className="summary-card">
            <div className="picker-heading">
              <span className="section-number">04</span>
              <div>
                <h2>提出する</h2>
              </div>
            </div>
            <div className="summary-stat">
              <span>勤務可能</span>
              <strong>
                {selectedCount}
                <small>枠</small>
              </strong>
            </div>
            <div className="summary-stat">
              <span>同僚希望</span>
              <strong>
                {coworkers.size}
                <small>人</small>
              </strong>
            </div>
            <div className="summary-divider" />
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
            <Button
              onClick={() => void submit()}
              disabled={!canSubmit || editUnavailable}
              className="full-width"
            >
              <Send size={17} />
              {editToken ? "変更を保存" : "勤務希望を提出"}
            </Button>
            <small>
              {editToken
                ? dirty
                  ? "変更は未保存です"
                  : "保存済み"
                : "初回提出後に編集用リンクを発行します"}
            </small>
          </Card>
        </aside>
      </div>
    </div>
  );
}
