import { useEffect, useMemo, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import {
  CalendarDays,
  Check,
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
import { readService, shiftService } from "../services";
import { ApiError, type ParticipantRecruitmentDetail } from "../apiTypes";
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
  const demo = params.get("demo") === "1";
  const editToken = params.get("edit") || "";
  const [apiDetail, setApiDetail] = useState<ParticipantRecruitmentDetail | null>(null);
  const [detailError, setDetailError] = useState("");
  const [detailAttempt, setDetailAttempt] = useState(0);
  const [editState, setEditState] = useState<
    "new" | "loading" | "verified" | "invalid" | "error"
  >("new");
  const [editAttempt, setEditAttempt] = useState(0);
  const [editingMemberId, setEditingMemberId] = useState<number | null>(null);
  const [name, setName] = useState("");
  const [departmentId, setDepartmentId] = useState(0);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [coworkers, setCoworkers] = useState<Set<number>>(new Set());
  const [unregisteredNames, setUnregisteredNames] = useState<string[]>([]);
  const [unregisteredInput, setUnregisteredInput] = useState("");
  const [dayId, setDayId] = useState(0);
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState("");
  const [justSubmitted, setJustSubmitted] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (demo) return;
    let active = true;
    setApiDetail(null);
    setDetailError("");
    if (!Number.isSafeInteger(recruitmentId) || recruitmentId < 1) {
      setDetailError("募集が見つかりません。");
      return;
    }
    void readService.getParticipantRecruitment(recruitmentId)
      .then((detail) => { if (active) setApiDetail(detail); })
      .catch((reason: unknown) => {
        if (active) setDetailError(reason instanceof Error ? reason.message : "募集を取得できませんでした。");
      });
    return () => { active = false; };
  }, [demo, recruitmentId, detailAttempt]);

  const recruitment = demo
    ? data?.recruitments.find((item) => item.recruitment_id === recruitmentId)
    : apiDetail?.recruitment;
  const departments = useMemo(
    () => demo ?
      data?.departments.filter(
        (item) => item.recruitment_id === recruitmentId,
      ) || [] : apiDetail?.departments || [],
    [data, apiDetail, demo, recruitmentId],
  );
  const members = useMemo(
    () => demo ?
      data?.members.filter((item) => item.recruitment_id === recruitmentId) ||
      [] : apiDetail?.coworkerCandidates || [],
    [data, apiDetail, demo, recruitmentId],
  );
  const days = useMemo(
    () => demo ?
      data?.days
        .filter((item) => item.recruitment_id === recruitmentId)
        .sort((a, b) => a.date.localeCompare(b.date)) || []
      : [...(apiDetail?.days || [])].sort((a, b) => a.date.localeCompare(b.date)),
    [data, apiDetail, demo, recruitmentId],
  );
  const timeSlots = demo ? data?.timeSlots || [] : apiDetail?.timeSlots || [];

  useEffect(() => {
    if (days.length && !days.some((item) => item.day_id === dayId))
      setDayId(days[0].day_id);
  }, [days, dayId]);
  useEffect(() => {
    if (!demo || !editToken) {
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
        setUnregisteredNames(submission.preferred_names ?? []);
        setUnregisteredInput("");
        setDirty(false);
        setError("");
        setEditState("verified");
      })
      .catch((reason: unknown) => {
        if (active) {
          setEditState(
            (reason instanceof ApiError && (reason.status === 401 || reason.status === 403)) ||
              (reason instanceof Error && reason.message.includes("無効"))
              ? "invalid"
              : "error",
          );
        }
      });
    return () => {
      active = false;
    };
  }, [demo, recruitmentId, editToken, editAttempt]);

  if (!demo && detailError)
    return <div className="page-container"><div className="warning-strip" role="alert">{detailError}<button type="button" onClick={() => setDetailAttempt((value) => value + 1)}>再試行</button></div></div>;
  if (!demo && !apiDetail)
    return <div className="page-container" role="status">読み込み中…</div>;
  if (demo && !data)
    return <div className="page-container" role="status">読み込み中…</div>;
  if (!recruitment)
    return <div className="page-container">募集が見つかりません。</div>;
  const slotsForValidDay = (item: (typeof days)[number]) =>
    slotsForDay(item, timeSlots).filter(
      (slot) =>
        toMinutes(slot.start_time) + recruitment.slot_minutes <=
        toMinutes(item.end_time),
    );
  const day = days.find((item) => item.day_id === dayId);
  const slots = day ? slotsForValidDay(day) : [];
  const validSlots = days.flatMap(slotsForValidDay);
  const accepting =
    recruitment.status === "OPEN" &&
    new Date(recruitment.deadline).getTime() >= Date.now();
  const canSubmit = demo && accepting;
  const editUnavailable = !!editToken && editState !== "verified";
  const selectedCount = validSlots.filter((item) =>
    selected.has(item.time_slot_id),
  ).length;
  const daySelectedCount = slots.filter((item) =>
    selected.has(item.time_slot_id),
  ).length;
  const privateLink = `${window.location.origin}/recruitments/${recruitmentId}/availability?demo=1&edit=${encodeURIComponent(editToken)}`;
  const pendingNames = [
    ...new Set([
      ...unregisteredNames,
      ...(unregisteredInput.trim() ? [unregisteredInput.trim()] : []),
    ]),
  ];
  const addUnregisteredName = () => {
    const value = unregisteredInput.trim();
    if (!value) return;
    setUnregisteredNames((current) => [...new Set([...current, value])]);
    setUnregisteredInput("");
    setDirty(true);
    setJustSubmitted(false);
  };

  const updateSelection = (next: Set<number>) => {
    setSelected(next);
    setDirty(true);
    setJustSubmitted(false);
  };
  const chooseHour = (group: TimeSlot[], choice: "full" | "first" | "second") => {
    const [first, second] = group;
    const current = selected.has(first.time_slot_id) && selected.has(second.time_slot_id)
      ? "full"
      : selected.has(first.time_slot_id)
        ? "first"
        : selected.has(second.time_slot_id)
          ? "second"
          : "none";
    const next = new Set(selected);
    next.delete(first.time_slot_id);
    next.delete(second.time_slot_id);
    if (current !== choice) {
      if (choice === "full" || choice === "first") next.add(first.time_slot_id);
      if (choice === "full" || choice === "second") next.add(second.time_slot_id);
    }
    updateSelection(next);
  };
  const toggleSlot = (slotId: number) => {
    const next = new Set(selected);
    if (next.has(slotId)) next.delete(slotId);
    else next.add(slotId);
    updateSelection(next);
  };
  const clearDay = () => {
    const next = new Set(selected);
    for (const slot of slots) next.delete(slot.time_slot_id);
    updateSelection(next);
  };

  const blocks: TimeSlot[][] = [];
  if (recruitment.slot_minutes === 30) {
    for (let i = 0; i < slots.length; i++) {
      const current = slots[i],
        next = slots[i + 1];
      if (
        next &&
        toMinutes(next.start_time) === toMinutes(current.start_time) + 30
      ) {
        blocks.push([current, next]);
        i++;
      } else blocks.push([current]);
    }
  } else for (const slot of slots) blocks.push([slot]);

  const submit = async () => {
    if (!demo) return;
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
          time_slot_ids: validSlots
            .filter((slot) => selected.has(slot.time_slot_id))
            .map((slot) => slot.time_slot_id),
          preferred_member_ids: [...coworkers],
          preferred_names: pendingNames,
          edit_token: editToken || undefined,
        }),
      editToken ? "勤務希望を更新しました。" : "勤務希望を提出しました。",
    );
    if (!result) return;
    setEditingMemberId(result.member.member_id);
    setUnregisteredNames(result.preferred_names);
    setUnregisteredInput("");
    setDirty(false);
    setJustSubmitted(true);
    setCopied(false);
    if (!editToken) setParams({ demo: "1", edit: result.edit_token }, { replace: true });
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
          <Link2 size={15} /> {demo ? "共有リンクからの勤務希望" : "公開募集"}
        </span>
        <h1>{demo ? "勤務希望を入力" : "募集詳細"}</h1>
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
          {!demo && (
            <div className="warning-strip" role="status">
              <Info size={18} /> 募集情報はAPIから表示しています。勤務希望の提出APIは未接続です。
            </div>
          )}
          {!demo && (!days.length || !departments.length || !timeSlots.length) && (
            <div className="warning-strip" role="status">
              <Info size={18} /> 開催日・部署・時間枠の設定がまだありません。
            </div>
          )}
          {demo && !accepting && (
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
                  setUnregisteredNames([]);
                  setUnregisteredInput("");
                }}
              >
                新規提出に切り替える
              </button>
            </div>
          )}
          {editState === "error" && (
            <div className="warning-strip" role="alert">
              <LockKeyhole size={18} /> 編集内容を取得できませんでした。
              <button type="button" onClick={() => setEditAttempt((value) => value + 1)}>再試行</button>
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
            <div className="availability-day-actions">
              <span>{daySelectedCount}枠・{(daySelectedCount * recruitment.slot_minutes / 60).toLocaleString("ja-JP", { maximumFractionDigits: 2 })}時間選択中</span>
              <button type="button" onClick={clearDay} disabled={!daySelectedCount || !canSubmit || editUnavailable}>この日を全解除</button>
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
                  <div
                    key={first.time_slot_id}
                    className="availability-time-row"
                  >
                    <span className="availability-time-label">
                      {displayTime(first.start_time)}〜{end}
                    </span>
                    {group.length === 2 ? (
                      <div className="availability-choice-buttons">
                        {([ ["full", "フル"], ["first", "前半30分"], ["second", "後半30分"] ] as const).map(([choice, label]) => (
                          <button
                            key={choice}
                            type="button"
                            className={`availability-choice ${state === choice ? "active" : ""}`}
                            aria-pressed={state === choice}
                            aria-label={`${displayTime(first.start_time)}〜${end} ${label}`}
                            disabled={!canSubmit || editUnavailable}
                            onClick={() => chooseHour(group, choice)}
                          >
                            {state === choice && <Check size={16} aria-hidden="true" />}
                            {label}
                          </button>
                        ))}
                      </div>
                    ) : (
                      <button
                        type="button"
                        className={`availability-choice availability-single-choice ${state === "full" ? "active" : ""}`}
                        aria-pressed={state === "full"}
                        aria-label={`${displayTime(first.start_time)}〜${end} ${state === "full" ? "選択中" : "選択する"}`}
                        disabled={!canSubmit || editUnavailable}
                        onClick={() => toggleSlot(first.time_slot_id)}
                      >
                        {state === "full" && <Check size={16} aria-hidden="true" />}
                        {recruitment.slot_minutes === 30 ? "この30分" : "勤務可能"}
                      </button>
                    )}
                  </div>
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
            <div className="unregistered-coworkers">
              <label htmlFor="unregistered-coworker-name">未登録の人の名前</label>
              <div className="unregistered-coworker-entry">
                <Input
                  id="unregistered-coworker-name"
                  value={unregisteredInput}
                  maxLength={100}
                  placeholder="名前を入力"
                  disabled={!canSubmit || editUnavailable}
                  onChange={(event) => {
                    setUnregisteredInput(event.target.value);
                    setDirty(true);
                    setJustSubmitted(false);
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      addUnregisteredName();
                    }
                  }}
                />
                <Button
                  type="button"
                  variant="secondary"
                  disabled={!unregisteredInput.trim() || !canSubmit || editUnavailable}
                  onClick={addUnregisteredName}
                >追加</Button>
              </div>
              {unregisteredNames.length > 0 && (
                <div className="unregistered-coworker-list">
                  {unregisteredNames.map((value) => (
                    <span key={value}>
                      {value}
                      <button
                        type="button"
                        aria-label={`${value}を削除`}
                        disabled={!canSubmit || editUnavailable}
                        onClick={() => {
                          setUnregisteredNames((current) => current.filter((item) => item !== value));
                          setDirty(true);
                          setJustSubmitted(false);
                        }}
                      >×</button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </Card>
          <Card className="availability-preview summary-card">
            <div className="picker-heading">
              <span className="section-number">04</span>
              <div><h2>勤務希望プレビュー</h2></div>
            </div>
            <div className="availability-preview-days">
              {days.map((item) => {
                const daySlots = slotsForValidDay(item);
                const count = daySlots.filter((slot) => selected.has(slot.time_slot_id)).length;
                return (
                  <div className="availability-preview-day" key={item.day_id}>
                    <div className="availability-preview-day-heading">
                      <strong>{formatDate(item.date)}</strong>
                      <span>{count ? `${count}枠・${(count * recruitment.slot_minutes / 60).toLocaleString("ja-JP", { maximumFractionDigits: 2 })}時間` : "未選択"}</span>
                    </div>
                    <div className="availability-preview-range">{displayTime(item.start_time)}〜{displayTime(item.end_time)}</div>
                    {daySlots.length ? (
                      <div className="availability-preview-track" role="img" aria-label={`${formatDate(item.date)} ${count}枠選択中`}>
                        {daySlots.map((slot) => (
                          <span
                            key={slot.time_slot_id}
                            className={selected.has(slot.time_slot_id) ? "selected" : ""}
                            title={`${displayTime(slot.start_time)}〜${toTime(toMinutes(slot.start_time) + recruitment.slot_minutes)}`}
                          />
                        ))}
                      </div>
                    ) : <p className="availability-preview-empty">時間枠なし</p>}
                    <div className="availability-preview-axis"><span>{displayTime(item.start_time)}</span><span>{displayTime(item.end_time)}</span></div>
                  </div>
                );
              })}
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
            {demo && <small>
              {editToken
                ? dirty
                  ? "変更は未保存です"
                  : "保存済み"
                : "初回提出後に編集用リンクを発行します"}
            </small>}
          </Card>
        </div>
      </div>
    </div>
  );
}
