import type {
  Assignment,
  Availability,
  Department,
  EventDay,
  Member,
  PreferredCoworker,
  RecruitmentAdmin,
  RecruitmentStatus,
  RecruitmentInput,
  ParticipantSubmissionInput,
  ShiftRecruitment,
  TimeSlot,
  WorkSlot,
} from "./types";

/** API-facing read models. None of these types contains members.edit_token_hash. */
export interface PublicRecruitmentSummary {
  recruitment_id: number;
  name: string;
  description: string | null;
  deadline: string; // ISO 8601 instant with an offset
  status: RecruitmentStatus;
  first_day: string | null; // LocalDate: YYYY-MM-DD
  day_count: number;
  member_count: number;
}

export interface ParticipantRecruitmentDetail {
  recruitment: Pick<ShiftRecruitment, "recruitment_id" | "name" | "description" | "deadline" | "status" | "slot_minutes">;
  days: EventDay[];
  departments: Department[];
  timeSlots: TimeSlot[];
  coworkerCandidates: Pick<Member, "member_id" | "department_id" | "name">[];
}

export interface AdminRecruitmentDetail {
  recruitment: ShiftRecruitment;
  days: EventDay[];
  departments: Department[];
  admins: RecruitmentAdmin[];
  /** Added by Spring Boot when concurrent editing is implemented. */
  revision?: string;
}

export interface AdminScheduleDetail extends AdminRecruitmentDetail {
  members: Member[];
  timeSlots: TimeSlot[];
  workSlots: WorkSlot[];
  availabilities: Availability[];
  assignments: Assignment[];
  preferredCoworkers: PreferredCoworker[];
  pendingCoworkerWishes: {
    wish_id: number;
    member_id: number;
    recruitment_id: number;
    entered_name: string;
  }[];
}

export interface PublishedShiftDetail {
  recruitment: Pick<ShiftRecruitment, "recruitment_id" | "name" | "status" | "slot_minutes">;
  days: EventDay[];
  departments: Department[];
  members: Pick<Member, "member_id" | "name" | "role" | "department_id">[];
  timeSlots: TimeSlot[];
  workSlots: Pick<WorkSlot, "work_slot_id" | "department_id" | "time_slot_id">[];
  assignments: Pick<Assignment, "member_id" | "work_slot_id" | "time_slot_id">[];
}

/** Candidate request DTOs: IDs are path parameters; edit credentials are transport credentials. */
export type RecruitmentWriteRequest = Omit<RecruitmentInput, "recruitment_id">;
export type ParticipantSubmissionWriteRequest = Omit<ParticipantSubmissionInput, "edit_token">;
export interface AssignmentSaveRequest {
  assignments: Pick<Assignment, "member_id" | "work_slot_id">[];
  expectedRevision?: string;
}

/** Input/output contracts will be finalized per level; never send a DB row containing secrets. */
export interface ApiErrorBody {
  code: string;
  message: string;
  fieldErrors?: Record<string, string>;
}

export class ApiError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly status?: number,
    public readonly fieldErrors?: Record<string, string>,
  ) {
    super(message);
    this.name = "ApiError";
  }
}
