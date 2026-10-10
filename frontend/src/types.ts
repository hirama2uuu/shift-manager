/** Column names mirror supabase/create_tables.sql. IDs are numeric identity values. */
export type RecruitmentStatus = "OPEN" | "CLOSED" | "PUBLISHED";
export type MemberRole = "GENERAL" | "LEADER";

export interface ShiftRecruitment {
  recruitment_id: number;
  name: string;
  description: string | null;
  deadline: string;
  created_at: string;
  status: RecruitmentStatus;
  slot_minutes: number;
}
export interface RecruitmentAdmin {
  user_id: string;
  recruitment_id: number;
}
export interface Department {
  department_id: number;
  recruitment_id: number;
  name: string;
}
export interface EventDay {
  day_id: number;
  recruitment_id: number;
  date: string;
  start_time: string;
  end_time: string;
}
export interface Member {
  member_id: number;
  recruitment_id: number;
  department_id: number;
  name: string;
  role: MemberRole;
}
export interface TimeSlot {
  time_slot_id: number;
  recruitment_id: number;
  day_id: number;
  start_time: string;
}
export interface WorkSlot {
  work_slot_id: number;
  department_id: number;
  time_slot_id: number;
  recruitment_id: number;
  required_members: number;
  required_leaders: number;
}
export interface Availability {
  member_id: number;
  time_slot_id: number;
  recruitment_id: number;
}
export interface Assignment {
  member_id: number;
  work_slot_id: number;
  time_slot_id: number;
  recruitment_id: number;
}
export interface PreferredCoworker {
  member_id: number;
  preferred_member_id: number;
  recruitment_id: number;
}

export interface StoreData {
  recruitments: ShiftRecruitment[];
  admins: RecruitmentAdmin[];
  departments: Department[];
  days: EventDay[];
  members: Member[];
  timeSlots: TimeSlot[];
  workSlots: WorkSlot[];
  availabilities: Availability[];
  assignments: Assignment[];
  preferredCoworkers: PreferredCoworker[];
}

export interface DayInput {
  day_id?: number;
  date: string;
  start_time: string;
  end_time: string;
}
export interface RecruitmentInput {
  recruitment_id?: number;
  name: string;
  description: string;
  deadline: string;
  status: RecruitmentStatus;
  slot_minutes: number;
  days: DayInput[];
  departments: { department_id?: number; name: string }[];
}
export interface MemberInput {
  member_id?: number;
  recruitment_id: number;
  department_id: number;
  name: string;
  role: MemberRole;
}
export interface AdminDisplay {
  user_id: string;
  label: string;
}

/** Proposed REST payloads; the Spring Boot API can map these to its own DTOs. */
/** Mock participant workflow. The edit token is independent of a person's name. */
export interface ParticipantSubmissionInput {
  name: string;
  department_id: number;
  time_slot_ids: number[];
  preferred_member_ids: number[];
  edit_token?: string;
}
export interface ParticipantSubmission {
  member: Member;
  time_slot_ids: number[];
  preferred_member_ids: number[];
}
export interface ParticipantSubmissionResult extends ParticipantSubmission {
  edit_token: string;
}
export interface RequirementUpdate {
  work_slot_id: number;
  required_members: number;
  required_leaders: number;
}
export interface AssignmentUpdate {
  work_slot_id: number;
  member_id: number;
  assigned: boolean;
}
export interface AssignmentMove {
  member_id: number;
  time_slot_id: number;
  from_work_slot_id: number | null;
  to_work_slot_id: number | null;
}
export interface GenerateResult {
  assignments: Assignment[];
  warnings: string[];
}

export interface ShiftService {
  getSnapshot(): Promise<StoreData>;
  saveRecruitment(input: RecruitmentInput): Promise<ShiftRecruitment>;
  deleteRecruitment(id: number): Promise<void>;
  addAdmin(recruitmentId: number, label: string): Promise<void>;
  removeAdmin(recruitmentId: number, userId: string): Promise<void>;
  saveMember(input: MemberInput): Promise<Member>;
  deleteMember(memberId: number): Promise<void>;
  getParticipantSubmission(
    recruitmentId: number,
    editToken: string,
  ): Promise<ParticipantSubmission>;
  submitParticipantAvailability(
    recruitmentId: number,
    input: ParticipantSubmissionInput,
  ): Promise<ParticipantSubmissionResult>;
  updateRequirement(input: RequirementUpdate): Promise<void>;
  setAssignment(input: AssignmentUpdate): Promise<void>;
  moveAssignment(input: AssignmentMove): Promise<void>;
  generatePreview(recruitmentId: number): Promise<GenerateResult>;
  saveGenerated(
    recruitmentId: number,
    assignments: Assignment[],
  ): Promise<void>;
  publish(recruitmentId: number): Promise<void>;
}
