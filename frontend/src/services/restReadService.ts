import { ApiError } from "../apiTypes";
import type { ParticipantRecruitmentDetail, PublicRecruitmentSummary } from "../apiTypes";
import type { RecruitmentStatus } from "../types";

type PublicSummaryResponse = {
  recruitmentId: number;
  name: string;
  description: string | null;
  deadline: string;
  status: RecruitmentStatus;
  firstDay: string | null;
  dayCount: number;
  memberCount: number;
};

type ParticipantDetailResponse = {
  recruitmentId: number;
  name: string;
  description: string | null;
  deadline: string;
  status: RecruitmentStatus;
  slotMinutes: number;
  days: { dayId: number; date: string; startTime: string; endTime: string }[];
  departments: { departmentId: number; name: string }[];
  timeSlots: { timeSlotId: number; dayId: number; startTime: string }[];
};

async function getJson<T>(path: string): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, { headers: { Accept: "application/json" } });
  } catch {
    throw new ApiError("NETWORK_ERROR", "APIに接続できません。Spring Bootの起動を確認してください。");
  }
  if (!response.ok) {
    throw new ApiError(
      "HTTP_ERROR",
      response.status === 404 ? "募集が見つかりません。" : "募集を取得できませんでした。再試行してください。",
      response.status,
    );
  }
  try {
    return await response.json() as T;
  } catch {
    throw new ApiError("INVALID_RESPONSE", "APIの応答を読み取れませんでした。");
  }
}

export async function getPublicRecruitments(): Promise<PublicRecruitmentSummary[]> {
  const items = await getJson<PublicSummaryResponse[]>("/api/recruitments");
  if (!Array.isArray(items)) throw new ApiError("INVALID_RESPONSE", "募集一覧の形式が正しくありません。");
  return items.map((item) => ({
    recruitment_id: item.recruitmentId,
    name: item.name,
    description: item.description,
    deadline: item.deadline,
    status: item.status,
    first_day: item.firstDay,
    day_count: item.dayCount,
    member_count: item.memberCount,
  }));
}

export async function getParticipantRecruitment(recruitmentId: number): Promise<ParticipantRecruitmentDetail> {
  const item = await getJson<ParticipantDetailResponse>(`/api/public/recruitments/${recruitmentId}`);
  if (!item || !Array.isArray(item.days) || !Array.isArray(item.departments) || !Array.isArray(item.timeSlots)) {
    throw new ApiError("INVALID_RESPONSE", "募集詳細の形式が正しくありません。");
  }
  return {
    recruitment: {
      recruitment_id: item.recruitmentId,
      name: item.name,
      description: item.description,
      deadline: item.deadline,
      status: item.status,
      slot_minutes: item.slotMinutes,
    },
    days: item.days.map((day) => ({
      recruitment_id: item.recruitmentId,
      day_id: day.dayId,
      date: day.date,
      start_time: day.startTime,
      end_time: day.endTime,
    })),
    departments: item.departments.map((department) => ({
      recruitment_id: item.recruitmentId,
      department_id: department.departmentId,
      name: department.name,
    })),
    timeSlots: item.timeSlots.map((slot) => ({
      recruitment_id: item.recruitmentId,
      time_slot_id: slot.timeSlotId,
      day_id: slot.dayId,
      start_time: slot.startTime,
    })),
    coworkerCandidates: [], // The current public detail API does not expose members.
  };
}
