import type { EventDay, ShiftRecruitment, TimeSlot } from "./types";

/** Older Mock snapshots predate this setting and retain their previous behavior. */
export const allowsCrossDepartment = (
  recruitment: Pick<ShiftRecruitment, "allowCrossDepartment">,
) => recruitment.allowCrossDepartment ?? true;

export const toMinutes = (time: string) => {
  const [h, m] = time.slice(0, 5).split(":").map(Number);
  return h * 60 + m;
};
export const toTime = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
export const displayTime = (time: string) => time.slice(0, 5);
export const formatDate = (date: string) =>
  new Intl.DateTimeFormat("ja-JP", {
    month: "long",
    day: "numeric",
    weekday: "short",
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`));
export const formatDateTime = (value: string) =>
  new Intl.DateTimeFormat("ja-JP", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Tokyo",
  }).format(new Date(value));
export const slotsForDay = (day: EventDay, slots: TimeSlot[]) =>
  slots
    .filter((s) => s.day_id === day.day_id)
    .sort((a, b) => toMinutes(a.start_time) - toMinutes(b.start_time));
export const initials = (name: string) => name.trim().slice(0, 1) || "?";
export const statusLabel = {
  OPEN: "募集中",
  CLOSED: "締切済み",
  PUBLISHED: "公開中",
} as const;
