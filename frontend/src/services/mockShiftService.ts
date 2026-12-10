import type {
  Assignment,
  AssignmentMove,
  AssignmentUpdate,
  GenerateResult,
  Member,
  MemberInput,
  ParticipantSubmission,
  ParticipantSubmissionInput,
  ParticipantSubmissionResult,
  RecruitmentInput,
  RequirementUpdate,
  ShiftRecruitment,
  ShiftService,
  StoreData,
} from "../types";
import { createSeed } from "../mock/seed";
import { allowsCrossDepartment, toMinutes, toTime } from "../utils";
import type {
  AdminRecruitmentDetail,
  AdminScheduleDetail,
  ParticipantRecruitmentDetail,
  PublishedShiftDetail,
  PublicRecruitmentSummary,
} from "../apiTypes";

const KEY = "shiftly-demo-v1";
const EDIT_KEY = "shiftly-demo-edit-links-v1";
type EditTokenRecord = {
  token: string;
  recruitment_id: number;
  member_id: number;
};
const copy = <T>(value: T): T => structuredClone(value);
const nextId = <T, K extends keyof T>(items: T[], key: K) =>
  Math.max(0, ...items.map((item) => Number(item[key]) || 0)) + 1;
const emailId = (label: string) => label.trim().toLowerCase();

class MockShiftService implements ShiftService {
  private data: StoreData;
  private editTokens: EditTokenRecord[];

  constructor() {
    try {
      this.data =
        JSON.parse(localStorage.getItem(KEY) || "null") || createSeed();
    } catch {
      this.data = createSeed();
    }
    this.data.preferredCoworkerNames ??= [];
    try {
      this.editTokens = JSON.parse(localStorage.getItem(EDIT_KEY) || "[]");
    } catch {
      this.editTokens = [];
    }
  }

  private persist() {
    localStorage.setItem(KEY, JSON.stringify(this.data));
    localStorage.setItem(EDIT_KEY, JSON.stringify(this.editTokens));
  }
  private validatePlacement(
    member: Member,
    work: StoreData["workSlots"][number],
  ) {
    const recruitment = this.data.recruitments.find(
      (item) => item.recruitment_id === work.recruitment_id,
    );
    if (!recruitment || member.recruitment_id !== work.recruitment_id)
      throw new Error("配置先とメンバーを確認してください。");
    if (
      !allowsCrossDepartment(recruitment) &&
      member.department_id !== work.department_id
    )
      throw new Error("この募集では所属部署以外へ配置できません。");
  }
  async getSnapshot() {
    return copy(this.data);
  }

  async getPublicRecruitments(): Promise<PublicRecruitmentSummary[]> {
    return this.data.recruitments.map((item) => {
      const days = this.data.days
        .filter((day) => day.recruitment_id === item.recruitment_id)
        .sort((a, b) => a.date.localeCompare(b.date));
      return {
        recruitment_id: item.recruitment_id,
        name: item.name,
        description: item.description,
        deadline: item.deadline,
        status: item.status,
        first_day: days[0]?.date ?? null,
        day_count: days.length,
        member_count: this.data.members.filter(
          (member) => member.recruitment_id === item.recruitment_id,
        ).length,
      };
    });
  }

  async getParticipantRecruitment(recruitmentId: number): Promise<ParticipantRecruitmentDetail> {
    const item = this.data.recruitments.find((r) => r.recruitment_id === recruitmentId);
    if (!item) throw new Error("募集が見つかりません。");
    return copy({
      recruitment: {
        recruitment_id: item.recruitment_id,
        name: item.name,
        description: item.description,
        deadline: item.deadline,
        status: item.status,
        slot_minutes: item.slot_minutes,
      },
      days: this.data.days.filter((day) => day.recruitment_id === recruitmentId),
      departments: this.data.departments.filter((dept) => dept.recruitment_id === recruitmentId),
      timeSlots: this.data.timeSlots.filter((slot) => slot.recruitment_id === recruitmentId),
      coworkerCandidates: this.data.members
        .filter((member) => member.recruitment_id === recruitmentId)
        .map(({ member_id, department_id, name }) => ({ member_id, department_id, name })),
    });
  }

  async getAdminRecruitments(): Promise<ShiftRecruitment[]> {
    return copy(this.data.recruitments);
  }

  async getAdminRecruitment(recruitmentId: number): Promise<AdminRecruitmentDetail> {
    const recruitment = this.data.recruitments.find((r) => r.recruitment_id === recruitmentId);
    if (!recruitment) throw new Error("募集が見つかりません。");
    return copy({
      recruitment,
      days: this.data.days.filter((day) => day.recruitment_id === recruitmentId),
      departments: this.data.departments.filter((dept) => dept.recruitment_id === recruitmentId),
      admins: this.data.admins.filter((admin) => admin.recruitment_id === recruitmentId),
    });
  }

  async getAdminSchedule(recruitmentId: number): Promise<AdminScheduleDetail> {
    const detail = await this.getAdminRecruitment(recruitmentId);
    return copy({
      ...detail,
      members: this.data.members.filter((member) => member.recruitment_id === recruitmentId),
      timeSlots: this.data.timeSlots.filter((slot) => slot.recruitment_id === recruitmentId),
      workSlots: this.data.workSlots.filter((work) => work.recruitment_id === recruitmentId),
      availabilities: this.data.availabilities.filter((entry) => entry.recruitment_id === recruitmentId),
      assignments: this.data.assignments.filter((entry) => entry.recruitment_id === recruitmentId),
      preferredCoworkers: this.data.preferredCoworkers.filter((entry) => entry.recruitment_id === recruitmentId),
      pendingCoworkerWishes: (this.data.preferredCoworkerNames ?? [])
        .filter((entry) => entry.recruitment_id === recruitmentId)
        .map(({ wish_id, member_id, recruitment_id, name }) => ({
          wish_id, member_id, recruitment_id, entered_name: name,
        })),
    });
  }

  async getPublishedShift(recruitmentId: number): Promise<PublishedShiftDetail> {
    const item = this.data.recruitments.find((r) => r.recruitment_id === recruitmentId);
    if (!item || item.status !== "PUBLISHED") throw new Error("公開シフトが見つかりません。");
    return copy({
      recruitment: {
        recruitment_id: item.recruitment_id,
        name: item.name,
        status: item.status,
        slot_minutes: item.slot_minutes,
      },
      days: this.data.days.filter((day) => day.recruitment_id === recruitmentId),
      departments: this.data.departments.filter((dept) => dept.recruitment_id === recruitmentId),
      members: this.data.members
        .filter((member) => member.recruitment_id === recruitmentId)
        .map(({ member_id, department_id, name, role }) => ({ member_id, department_id, name, role })),
      timeSlots: this.data.timeSlots.filter((slot) => slot.recruitment_id === recruitmentId),
      workSlots: this.data.workSlots
        .filter((work) => work.recruitment_id === recruitmentId)
        .map(({ work_slot_id, department_id, time_slot_id }) => ({ work_slot_id, department_id, time_slot_id })),
      assignments: this.data.assignments
        .filter((entry) => entry.recruitment_id === recruitmentId)
        .map(({ member_id, work_slot_id, time_slot_id }) => ({ member_id, work_slot_id, time_slot_id })),
    });
  }

  async saveRecruitment(input: RecruitmentInput): Promise<ShiftRecruitment> {
    const name = input.name.trim();
    if (
      !name ||
      !input.deadline ||
      !input.days.length ||
      !input.departments.length
    )
      throw new Error("募集名・締切・開催日・部署を入力してください。");
    if (
      input.days.some(
        (day) =>
          !day.date || toMinutes(day.start_time) >= toMinutes(day.end_time),
      )
    )
      throw new Error("開催日時を確認してください。");
    if (new Set(input.days.map((day) => day.date)).size !== input.days.length)
      throw new Error("同じ開催日を重複して登録できません。");
    if (
      input.departments.some((d) => !d.name.trim()) ||
      new Set(input.departments.map((d) => d.name.trim())).size !==
        input.departments.length
    )
      throw new Error("部署名は空欄・重複を避けてください。");
    if (
      input.departments.some(
        (d) =>
          d.defaultRequiredMembers !== undefined &&
          (!Number.isInteger(d.defaultRequiredMembers) ||
            d.defaultRequiredMembers < 0),
      )
    )
      throw new Error("必要人数の初期値は0以上の整数にしてください。");
    const old = this.data.recruitments.find(
      (r) => r.recruitment_id === input.recruitment_id,
    );
    if (old && old.slot_minutes !== input.slot_minutes)
      throw new Error("作成後に時間枠の刻み幅は変更できません。");
    if (
      old &&
      input.allowCrossDepartment !== undefined &&
      input.allowCrossDepartment !== allowsCrossDepartment(old)
    )
      throw new Error("作成後に部署またぎ設定は変更できません。");
    const recruitment_id =
      old?.recruitment_id ?? nextId(this.data.recruitments, "recruitment_id");
    const item: ShiftRecruitment = {
      recruitment_id,
      name,
      description: input.description.trim() || null,
      deadline: new Date(`${input.deadline}:00+09:00`).toISOString(),
      created_at: old?.created_at ?? new Date().toISOString(),
      status: input.status,
      slot_minutes: input.slot_minutes,
      allowCrossDepartment: old
        ? allowsCrossDepartment(old)
        : (input.allowCrossDepartment ?? false),
    };
    this.data.recruitments = old
      ? this.data.recruitments.map((r) =>
          r.recruitment_id === recruitment_id ? item : r,
        )
      : [...this.data.recruitments, item];
    if (!old) this.data.admins.push({ recruitment_id, user_id: "demo-owner" });

    let nextDepartmentId = nextId(this.data.departments, "department_id");
    const departments = input.departments.map((d) => ({
      department_id: d.department_id ?? nextDepartmentId++,
      recruitment_id,
      name: d.name.trim(),
    }));
    const requestedDefaults = new Map(
      departments.map((dept, index) => [
        dept.department_id,
        input.departments[index].defaultRequiredMembers ?? 2,
      ]),
    );
    const departmentIds = new Set(departments.map((d) => d.department_id));
    const removedMemberIds = new Set(
      this.data.members
        .filter(
          (m) =>
            m.recruitment_id === recruitment_id &&
            !departmentIds.has(m.department_id),
        )
        .map((m) => m.member_id),
    );
    this.data.members = this.data.members.filter(
      (m) => !removedMemberIds.has(m.member_id),
    );
    this.editTokens = this.editTokens.filter(
      (record) => !removedMemberIds.has(record.member_id),
    );
    this.data.preferredCoworkers = this.data.preferredCoworkers.filter(
      (p) =>
        !removedMemberIds.has(p.member_id) &&
        !removedMemberIds.has(p.preferred_member_id),
    );
    this.data.preferredCoworkerNames = this.data.preferredCoworkerNames?.filter(
      (wish) => !removedMemberIds.has(wish.member_id),
    );
    this.data.departments = [
      ...this.data.departments.filter(
        (d) => d.recruitment_id !== recruitment_id,
      ),
      ...departments,
    ];

    let nextDayId = nextId(this.data.days, "day_id");
    const days = input.days.map((day) => ({
      day_id: day.day_id ?? nextDayId++,
      recruitment_id,
      date: day.date,
      start_time: day.start_time,
      end_time: day.end_time,
    }));
    this.data.days = [
      ...this.data.days.filter((d) => d.recruitment_id !== recruitment_id),
      ...days,
    ];
    const oldSlots = this.data.timeSlots.filter(
      (s) => s.recruitment_id === recruitment_id,
    );
    let nextSlotId = nextId(this.data.timeSlots, "time_slot_id");
    const slots = days.flatMap((day) => {
      const results: StoreData["timeSlots"] = [];
      for (
        let min = toMinutes(day.start_time);
        min < toMinutes(day.end_time);
        min += item.slot_minutes
      ) {
        const start_time = toTime(min);
        const match = oldSlots.find(
          (s) => s.day_id === day.day_id && s.start_time === start_time,
        );
        results.push({
          time_slot_id: match?.time_slot_id ?? nextSlotId++,
          recruitment_id,
          day_id: day.day_id,
          start_time,
        });
      }
      return results;
    });
    this.data.timeSlots = [
      ...this.data.timeSlots.filter((s) => s.recruitment_id !== recruitment_id),
      ...slots,
    ];
    const slotIds = new Set(slots.map((s) => s.time_slot_id));
    this.data.availabilities = this.data.availabilities.filter(
      (a) =>
        a.recruitment_id !== recruitment_id ||
        (slotIds.has(a.time_slot_id) && !removedMemberIds.has(a.member_id)),
    );
    const oldWork = this.data.workSlots.filter(
      (w) => w.recruitment_id === recruitment_id,
    );
    let nextWorkId = nextId(this.data.workSlots, "work_slot_id");
    const work = slots.flatMap((slot) =>
      departments.map((dept) => {
        const match = oldWork.find(
          (w) =>
            w.time_slot_id === slot.time_slot_id &&
            w.department_id === dept.department_id,
        );
        const previous = oldWork.find(
          (w) => w.department_id === dept.department_id,
        );
        const requiredMembers =
          match?.required_members ??
          previous?.required_members ??
          requestedDefaults.get(dept.department_id) ??
          2;
        return {
          work_slot_id: match?.work_slot_id ?? nextWorkId++,
          recruitment_id,
          time_slot_id: slot.time_slot_id,
          department_id: dept.department_id,
          required_members: requiredMembers,
          required_leaders: Math.min(
            match?.required_leaders ?? previous?.required_leaders ?? 1,
            requiredMembers,
          ),
        };
      }),
    );
    this.data.workSlots = [
      ...this.data.workSlots.filter((w) => w.recruitment_id !== recruitment_id),
      ...work,
    ];
    const workIds = new Set(work.map((w) => w.work_slot_id));
    this.data.assignments = this.data.assignments.filter(
      (a) =>
        a.recruitment_id !== recruitment_id ||
        (workIds.has(a.work_slot_id) && !removedMemberIds.has(a.member_id)),
    );
    this.persist();
    return copy(item);
  }

  async deleteRecruitment(id: number) {
    const memberIds = new Set(
      this.data.members
        .filter((m) => m.recruitment_id === id)
        .map((m) => m.member_id),
    );
    this.data.recruitments = this.data.recruitments.filter(
      (r) => r.recruitment_id !== id,
    );
    this.editTokens = this.editTokens.filter(
      (record) => record.recruitment_id !== id,
    );
    this.data.admins = this.data.admins.filter((a) => a.recruitment_id !== id);
    this.data.departments = this.data.departments.filter(
      (d) => d.recruitment_id !== id,
    );
    this.data.days = this.data.days.filter((d) => d.recruitment_id !== id);
    this.data.members = this.data.members.filter(
      (m) => m.recruitment_id !== id,
    );
    this.data.timeSlots = this.data.timeSlots.filter(
      (s) => s.recruitment_id !== id,
    );
    this.data.workSlots = this.data.workSlots.filter(
      (w) => w.recruitment_id !== id,
    );
    this.data.availabilities = this.data.availabilities.filter(
      (a) => a.recruitment_id !== id,
    );
    this.data.assignments = this.data.assignments.filter(
      (a) => a.recruitment_id !== id,
    );
    this.data.preferredCoworkers = this.data.preferredCoworkers.filter(
      (p) => !memberIds.has(p.member_id),
    );
    this.data.preferredCoworkerNames = this.data.preferredCoworkerNames?.filter(
      (wish) => wish.recruitment_id !== id,
    );
    this.persist();
  }

  async addAdmin(recruitmentId: number, label: string) {
    const user_id = emailId(label);
    if (!user_id)
      throw new Error(
        "共同管理者の表示名またはメールアドレスを入力してください。",
      );
    if (
      !this.data.admins.some(
        (a) => a.recruitment_id === recruitmentId && a.user_id === user_id,
      )
    )
      this.data.admins.push({ recruitment_id: recruitmentId, user_id });
    this.persist();
  }
  async removeAdmin(recruitmentId: number, userId: string) {
    if (userId === "demo-owner")
      throw new Error("デモのオーナーは削除できません。");
    this.data.admins = this.data.admins.filter(
      (a) => a.recruitment_id !== recruitmentId || a.user_id !== userId,
    );
    this.persist();
  }
  async saveMember(input: MemberInput): Promise<Member> {
    if (
      !input.name.trim() ||
      !this.data.departments.some(
        (d) =>
          d.department_id === input.department_id &&
          d.recruitment_id === input.recruitment_id,
      )
    )
      throw new Error("名前と所属部署を確認してください。");
    const member_id = input.member_id ?? nextId(this.data.members, "member_id");
    const member = { ...input, member_id, name: input.name.trim() };
    this.data.members = input.member_id
      ? this.data.members.map((m) => (m.member_id === member_id ? member : m))
      : [...this.data.members, member];
    this.persist();
    return copy(member);
  }
  async deleteMember(memberId: number) {
    this.editTokens = this.editTokens.filter(
      (record) => record.member_id !== memberId,
    );
    this.data.members = this.data.members.filter(
      (m) => m.member_id !== memberId,
    );
    this.data.availabilities = this.data.availabilities.filter(
      (a) => a.member_id !== memberId,
    );
    this.data.assignments = this.data.assignments.filter(
      (a) => a.member_id !== memberId,
    );
    this.data.preferredCoworkers = this.data.preferredCoworkers.filter(
      (p) => p.member_id !== memberId && p.preferred_member_id !== memberId,
    );
    this.data.preferredCoworkerNames = this.data.preferredCoworkerNames?.filter(
      (wish) => wish.member_id !== memberId,
    );
    this.persist();
  }
  async getParticipantSubmission(
    recruitmentId: number,
    editToken: string,
  ): Promise<ParticipantSubmission> {
    const record = this.editTokens.find(
      (item) =>
        item.token === editToken && item.recruitment_id === recruitmentId,
    );
    const member = this.data.members.find(
      (item) =>
        item.member_id === record?.member_id &&
        item.recruitment_id === recruitmentId,
    );
    if (!member)
      throw new Error("編集用リンクが無効です。管理者に確認してください。");
    return copy({
      member,
      time_slot_ids: this.data.availabilities
        .filter((item) => item.member_id === member.member_id)
        .map((item) => item.time_slot_id),
      preferred_member_ids: this.data.preferredCoworkers
        .filter((item) => item.member_id === member.member_id)
        .map((item) => item.preferred_member_id),
      preferred_names: (this.data.preferredCoworkerNames ?? [])
        .filter((item) => item.member_id === member.member_id)
        .map((item) => item.name),
    });
  }

  async submitParticipantAvailability(
    recruitmentId: number,
    input: ParticipantSubmissionInput,
  ): Promise<ParticipantSubmissionResult> {
    const recruitment = this.data.recruitments.find(
      (item) => item.recruitment_id === recruitmentId,
    );
    if (
      !recruitment ||
      recruitment.status !== "OPEN" ||
      new Date(recruitment.deadline).getTime() < Date.now()
    )
      throw new Error("この募集は勤務希望を受け付けていません。");
    const name = input.name.trim();
    if (!name || name.length > 100)
      throw new Error("名前を入力してください（100文字以内）。");
    if (
      !this.data.departments.some(
        (item) =>
          item.recruitment_id === recruitmentId &&
          item.department_id === input.department_id,
      )
    )
      throw new Error("所属部署を選択してください。");
    const validSlots = new Set(
      this.data.timeSlots
        .filter((s) => s.recruitment_id === recruitmentId)
        .map((s) => s.time_slot_id),
    );
    const time_slot_ids = [...new Set(input.time_slot_ids)];
    if (
      !time_slot_ids.length ||
      time_slot_ids.some((id) => !validSlots.has(id))
    )
      throw new Error("勤務できる時間を1枠以上選択してください。");
    const record = input.edit_token
      ? this.editTokens.find(
          (item) =>
            item.token === input.edit_token &&
            item.recruitment_id === recruitmentId,
        )
      : undefined;
    if (input.edit_token && !record)
      throw new Error("編集用リンクが無効です。");
    const existing = record
      ? this.data.members.find(
          (item) =>
            item.member_id === record.member_id &&
            item.recruitment_id === recruitmentId,
        )
      : undefined;
    if (record && !existing)
      throw new Error("編集対象のメンバーが見つかりません。");
    const member: Member = existing
      ? { ...existing, name, department_id: input.department_id }
      : {
          member_id: nextId(this.data.members, "member_id"),
          recruitment_id: recruitmentId,
          department_id: input.department_id,
          name,
          role: "GENERAL",
        };
    const validMembers = new Set(
      this.data.members
        .filter(
          (m) =>
            m.recruitment_id === recruitmentId &&
            m.member_id !== member.member_id,
        )
        .map((m) => m.member_id),
    );
    const preferred_member_ids = [...new Set(input.preferred_member_ids)];
    if (preferred_member_ids.some((id) => !validMembers.has(id)))
      throw new Error("一緒に働きたいメンバーを確認してください。");
    const preferred_names = [
      ...new Set((input.preferred_names ?? []).map((value) => value.trim()).filter(Boolean)),
    ];
    if (preferred_names.length > 20 || preferred_names.some((value) => value.length > 100))
      throw new Error("未登録メンバーの名前は20人以内・各100文字以内にしてください。");
    this.data.members = existing
      ? this.data.members.map((item) =>
          item.member_id === member.member_id ? member : item,
        )
      : [...this.data.members, member];
    this.data.availabilities = [
      ...this.data.availabilities.filter(
        (a) => a.member_id !== member.member_id,
      ),
      ...time_slot_ids.map((time_slot_id) => ({
        member_id: member.member_id,
        time_slot_id,
        recruitment_id: recruitmentId,
      })),
    ];
    this.data.preferredCoworkers = [
      ...this.data.preferredCoworkers.filter(
        (p) => p.member_id !== member.member_id,
      ),
      ...preferred_member_ids.map((preferred_member_id) => ({
        member_id: member.member_id,
        preferred_member_id,
        recruitment_id: recruitmentId,
      })),
    ];
    let nextWishId = nextId(this.data.preferredCoworkerNames ?? [], "wish_id");
    this.data.preferredCoworkerNames = [
      ...(this.data.preferredCoworkerNames ?? []).filter(
        (wish) => wish.member_id !== member.member_id,
      ),
      ...preferred_names.map((value) => ({
        wish_id: nextWishId++,
        member_id: member.member_id,
        recruitment_id: recruitmentId,
        name: value,
      })),
    ];
    const edit_token = record?.token ?? crypto.randomUUID();
    if (!record)
      this.editTokens.push({
        token: edit_token,
        recruitment_id: recruitmentId,
        member_id: member.member_id,
      });
    this.persist();
    return copy({ member, time_slot_ids, preferred_member_ids, preferred_names, edit_token });
  }
  async resolvePreferredCoworkerName(wishId: number, targetMemberId: number) {
    const wish = this.data.preferredCoworkerNames?.find((item) => item.wish_id === wishId);
    if (!wish) throw new Error("未登録の希望が見つかりません。");
    const target = this.data.members.find(
      (item) => item.member_id === targetMemberId && item.recruitment_id === wish.recruitment_id,
    );
    if (!target || target.member_id === wish.member_id)
      throw new Error("同じ募集の別のメンバーを選択してください。");
    this.data.preferredCoworkerNames = this.data.preferredCoworkerNames!.filter(
      (item) => item.wish_id !== wishId,
    );
    if (!this.data.preferredCoworkers.some(
      (item) => item.member_id === wish.member_id && item.preferred_member_id === targetMemberId,
    )) {
      this.data.preferredCoworkers.push({
        member_id: wish.member_id,
        preferred_member_id: targetMemberId,
        recruitment_id: wish.recruitment_id,
      });
    }
    this.persist();
  }
  async updateRequirement(input: RequirementUpdate) {
    if (
      input.required_members < 0 ||
      input.required_leaders < 0 ||
      input.required_leaders > input.required_members
    )
      throw new Error("必要リーダー数は必要人数以下にしてください。");
    this.data.workSlots = this.data.workSlots.map((w) =>
      w.work_slot_id === input.work_slot_id
        ? {
            ...w,
            required_members: input.required_members,
            required_leaders: input.required_leaders,
          }
        : w,
    );
    this.persist();
  }
  async setAssignment(input: AssignmentUpdate) {
    const work = this.data.workSlots.find(
      (w) => w.work_slot_id === input.work_slot_id,
    );
    const member = this.data.members.find(
      (m) => m.member_id === input.member_id,
    );
    if (!work || !member || work.recruitment_id !== member.recruitment_id)
      throw new Error("配置先とメンバーを確認してください。");
    if (input.assigned) {
      this.validatePlacement(member, work);
      if (
        this.data.assignments.some(
          (assignment) =>
            assignment.member_id === member.member_id &&
            assignment.time_slot_id === work.time_slot_id &&
            assignment.work_slot_id !== work.work_slot_id,
        )
      )
        throw new Error("このメンバーは同じ時間帯に既に配置されています。");
    }
    this.data.assignments = this.data.assignments.filter(
      (a) =>
        !(
          a.work_slot_id === input.work_slot_id &&
          a.member_id === input.member_id
        ),
    );
    if (input.assigned)
      this.data.assignments.push({
        member_id: input.member_id,
        work_slot_id: work.work_slot_id,
        time_slot_id: work.time_slot_id,
        recruitment_id: work.recruitment_id,
      });
    this.persist();
  }
  async moveAssignment(input: AssignmentMove) {
    const member = this.data.members.find(
      (m) => m.member_id === input.member_id,
    );
    const source =
      input.from_work_slot_id === null
        ? null
        : this.data.workSlots.find(
            (w) => w.work_slot_id === input.from_work_slot_id,
          );
    const target =
      input.to_work_slot_id === null
        ? null
        : this.data.workSlots.find(
            (w) => w.work_slot_id === input.to_work_slot_id,
          );
    if (
      !member ||
      (!source && !target) ||
      (input.from_work_slot_id !== null && !source) ||
      (input.to_work_slot_id !== null && !target) ||
      (source &&
        (source.recruitment_id !== member.recruitment_id ||
          source.time_slot_id !== input.time_slot_id)) ||
      (target && target.recruitment_id !== member.recruitment_id)
    )
      throw new Error("配置先とメンバーを確認してください。");
    if (
      source &&
      !this.data.assignments.some(
        (a) =>
          a.work_slot_id === source.work_slot_id &&
          a.member_id === member.member_id,
      )
    )
      throw new Error("移動元の配置が見つかりません。");
    if (
      target &&
      this.data.assignments.some(
        (a) =>
          a.member_id === member.member_id &&
          a.time_slot_id === target.time_slot_id &&
          a.work_slot_id !== source?.work_slot_id,
      )
    )
      throw new Error("移動先の時間帯には既に配置されています。");
    if (target) this.validatePlacement(member, target);
    if (source?.work_slot_id === target?.work_slot_id) return;
    this.data.assignments = this.data.assignments.filter(
      (a) =>
        !(
          a.member_id === member.member_id &&
          a.work_slot_id === source?.work_slot_id
        ),
    );
    if (
      target &&
      !this.data.assignments.some(
        (a) =>
          a.member_id === member.member_id &&
          a.work_slot_id === target.work_slot_id,
      )
    )
      this.data.assignments.push({
        member_id: member.member_id,
        work_slot_id: target.work_slot_id,
        time_slot_id: target.time_slot_id,
        recruitment_id: target.recruitment_id,
      });
    this.persist();
  }
  async generatePreview(recruitmentId: number): Promise<GenerateResult> {
    const recruitment = this.data.recruitments.find(
      (item) => item.recruitment_id === recruitmentId,
    );
    if (!recruitment) throw new Error("募集が見つかりません。");
    const crossDepartmentAllowed = allowsCrossDepartment(recruitment);
    const assignments: Assignment[] = [];
    const warnings: string[] = [];
    const slots = this.data.timeSlots.filter(
      (s) => s.recruitment_id === recruitmentId,
    );
    const members = this.data.members.filter(
      (m) => m.recruitment_id === recruitmentId,
    );
    const available = new Set(
      this.data.availabilities
        .filter((a) => a.recruitment_id === recruitmentId)
        .map((a) => `${a.member_id}:${a.time_slot_id}`),
    );
    const totalLoad = new Map<number, number>();
    for (const slot of slots) {
      const used = new Set<number>();
      for (const work of this.data.workSlots.filter(
        (w) => w.time_slot_id === slot.time_slot_id,
      )) {
        const candidates = members
          .filter(
            (m) =>
              !used.has(m.member_id) &&
              (crossDepartmentAllowed ||
                m.department_id === work.department_id) &&
              available.has(`${m.member_id}:${slot.time_slot_id}`),
          )
          .sort(
            (a, b) =>
              Number(b.department_id === work.department_id) -
                Number(a.department_id === work.department_id) ||
              (totalLoad.get(a.member_id) || 0) -
                (totalLoad.get(b.member_id) || 0),
          );
        const leaders = candidates
          .filter((m) => m.role === "LEADER")
          .slice(0, work.required_leaders);
        const selected = [
          ...leaders,
          ...candidates
            .filter((m) => !leaders.includes(m))
            .slice(0, Math.max(0, work.required_members - leaders.length)),
        ];
        for (const member of selected) {
          used.add(member.member_id);
          totalLoad.set(
            member.member_id,
            (totalLoad.get(member.member_id) || 0) + 1,
          );
          assignments.push({
            member_id: member.member_id,
            work_slot_id: work.work_slot_id,
            time_slot_id: slot.time_slot_id,
            recruitment_id: recruitmentId,
          });
        }
        if (selected.length < work.required_members)
          warnings.push(
            `${slot.start_time.slice(0, 5)} ${this.data.departments.find((d) => d.department_id === work.department_id)?.name}: 人数不足`,
          );
        if (leaders.length < work.required_leaders)
          warnings.push(
            `${slot.start_time.slice(0, 5)} ${this.data.departments.find((d) => d.department_id === work.department_id)?.name}: リーダー不足`,
          );
      }
    }
    return { assignments, warnings };
  }
  async saveGenerated(recruitmentId: number, assignments: Assignment[]) {
    const seen = new Set<string>();
    for (const assignment of assignments) {
      const work = this.data.workSlots.find(
        (item) => item.work_slot_id === assignment.work_slot_id,
      );
      const member = this.data.members.find(
        (item) => item.member_id === assignment.member_id,
      );
      if (
        !work ||
        !member ||
        work.recruitment_id !== recruitmentId ||
        assignment.recruitment_id !== recruitmentId ||
        assignment.time_slot_id !== work.time_slot_id
      )
        throw new Error("自動生成結果の配置先とメンバーを確認してください。");
      this.validatePlacement(member, work);
      const key = `${member.member_id}:${work.time_slot_id}`;
      if (seen.has(key))
        throw new Error("同じ時間帯に重複する配置があります。");
      seen.add(key);
    }
    this.data.assignments = [
      ...this.data.assignments.filter(
        (a) => a.recruitment_id !== recruitmentId,
      ),
      ...copy(assignments),
    ];
    this.persist();
  }
  async publish(recruitmentId: number) {
    this.data.recruitments = this.data.recruitments.map((r) =>
      r.recruitment_id === recruitmentId ? { ...r, status: "PUBLISHED" } : r,
    );
    this.persist();
  }
}

export const shiftService: ShiftService = new MockShiftService();
