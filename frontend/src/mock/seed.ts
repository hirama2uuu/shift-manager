import type { StoreData } from "../types";
import { toMinutes, toTime } from "../utils";

function dateOffset(days: number) {
  return new Date(Date.now() + 9 * 3600000 + days * 86400000)
    .toISOString()
    .slice(0, 10);
}
const deadline = (days: number) => `${dateOffset(days)}T23:59:00+09:00`;
const day1 = dateOffset(18),
  day2 = dateOffset(19),
  day3 = dateOffset(30);

export function createSeed(): StoreData {
  const recruitments: StoreData["recruitments"] = [
    {
      recruitment_id: 1,
      name: "デモ学園祭",
      description:
        "みんなでつくる、今年の学園祭。希望時間を登録してシフトを完成させましょう。",
      deadline: deadline(10),
      created_at: new Date().toISOString(),
      status: "OPEN",
      slot_minutes: 30,
    },
    {
      recruitment_id: 2,
      name: "デモ説明会",
      description: "来場者の案内と受付を担当します。",
      deadline: deadline(23),
      created_at: new Date().toISOString(),
      status: "PUBLISHED",
      slot_minutes: 30,
    },
  ];
  const departments: StoreData["departments"] = [
    { department_id: 1, recruitment_id: 1, name: "受付" },
    { department_id: 2, recruitment_id: 1, name: "会場案内" },
    { department_id: 3, recruitment_id: 1, name: "ステージ" },
    { department_id: 4, recruitment_id: 2, name: "受付" },
    { department_id: 5, recruitment_id: 2, name: "案内" },
  ];
  const days: StoreData["days"] = [
    {
      day_id: 1,
      recruitment_id: 1,
      date: day1,
      start_time: "09:00",
      end_time: "17:00",
    },
    {
      day_id: 2,
      recruitment_id: 1,
      date: day2,
      start_time: "09:00",
      end_time: "16:00",
    },
    {
      day_id: 3,
      recruitment_id: 2,
      date: day3,
      start_time: "10:00",
      end_time: "16:00",
    },
  ];
  const members: StoreData["members"] = [
    {
      member_id: 1,
      recruitment_id: 1,
      department_id: 1,
      name: "サンプルスタッフ 01",
      role: "LEADER",
    },
    {
      member_id: 2,
      recruitment_id: 1,
      department_id: 1,
      name: "サンプルスタッフ 02",
      role: "GENERAL",
    },
    {
      member_id: 3,
      recruitment_id: 1,
      department_id: 2,
      name: "サンプルスタッフ 03",
      role: "LEADER",
    },
    {
      member_id: 4,
      recruitment_id: 1,
      department_id: 2,
      name: "サンプルスタッフ 04",
      role: "GENERAL",
    },
    {
      member_id: 5,
      recruitment_id: 1,
      department_id: 3,
      name: "サンプルスタッフ 05",
      role: "LEADER",
    },
    {
      member_id: 6,
      recruitment_id: 1,
      department_id: 3,
      name: "サンプルスタッフ 06",
      role: "GENERAL",
    },
    {
      member_id: 7,
      recruitment_id: 1,
      department_id: 1,
      name: "サンプルスタッフ 07",
      role: "GENERAL",
    },
    {
      member_id: 8,
      recruitment_id: 2,
      department_id: 4,
      name: "サンプルスタッフ 08",
      role: "LEADER",
    },
    {
      member_id: 9,
      recruitment_id: 2,
      department_id: 5,
      name: "サンプルスタッフ 09",
      role: "GENERAL",
    },
  ];
  const timeSlots: StoreData["timeSlots"] = [];
  const workSlots: StoreData["workSlots"] = [];
  for (const day of days) {
    for (
      let min = toMinutes(day.start_time);
      min < toMinutes(day.end_time);
      min += 30
    ) {
      const time_slot_id = timeSlots.length + 1;
      timeSlots.push({
        time_slot_id,
        day_id: day.day_id,
        recruitment_id: day.recruitment_id,
        start_time: toTime(min),
      });
      for (const department of departments.filter(
        (d) => d.recruitment_id === day.recruitment_id,
      )) {
        workSlots.push({
          work_slot_id: workSlots.length + 1,
          recruitment_id: day.recruitment_id,
          department_id: department.department_id,
          time_slot_id,
          required_members: 2,
          required_leaders: 1,
        });
      }
    }
  }
  const availabilities: StoreData["availabilities"] = [];
  for (const member of members)
    for (const slot of timeSlots.filter(
      (s) => s.recruitment_id === member.recruitment_id,
    )) {
      const minute = toMinutes(slot.start_time);
      if (
        (member.member_id + Math.floor(minute / 60)) % 5 !== 0 &&
        minute < 15 * 60
      )
        availabilities.push({
          member_id: member.member_id,
          time_slot_id: slot.time_slot_id,
          recruitment_id: member.recruitment_id,
        });
    }
  const assignments: StoreData["assignments"] = [];
  for (const slot of timeSlots.filter((s) => s.recruitment_id === 2)) {
    for (const member of members.filter((m) => m.recruitment_id === 2)) {
      const work = workSlots.find(
        (w) =>
          w.time_slot_id === slot.time_slot_id &&
          w.department_id === member.department_id,
      )!;
      assignments.push({
        member_id: member.member_id,
        time_slot_id: slot.time_slot_id,
        work_slot_id: work.work_slot_id,
        recruitment_id: 2,
      });
    }
  }
  return {
    recruitments,
    admins: [
      { user_id: "demo-owner", recruitment_id: 1 },
      { user_id: "demo-owner", recruitment_id: 2 },
      { user_id: "demo-coordinator", recruitment_id: 1 },
    ],
    departments,
    days,
    members,
    timeSlots,
    workSlots,
    availabilities,
    assignments,
    preferredCoworkers: [
      { member_id: 1, preferred_member_id: 2, recruitment_id: 1 },
      { member_id: 2, preferred_member_id: 1, recruitment_id: 1 },
      { member_id: 3, preferred_member_id: 4, recruitment_id: 1 },
    ],
  };
}
