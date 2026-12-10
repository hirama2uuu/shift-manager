/** Mock remains the explicit default. Swap individual scoped reads as each API level arrives. */
import { shiftService as mockShiftService } from "./mockShiftService";
import * as restReadService from "./restReadService";
import type { ScopedReadService, ShiftService } from "../types";

export const shiftService: ShiftService = mockShiftService;
/** A screen can move to a REST read without changing Mock-backed writes. */
export const readService: ScopedReadService = {
  getPublicRecruitments: () => restReadService.getPublicRecruitments(),
  getParticipantRecruitment: (id) => restReadService.getParticipantRecruitment(id),
  getAdminRecruitments: () => mockShiftService.getAdminRecruitments(),
  getAdminRecruitment: (id) => mockShiftService.getAdminRecruitment(id),
  getAdminSchedule: (id) => mockShiftService.getAdminSchedule(id),
  getPublishedShift: (id) => mockShiftService.getPublishedShift(id),
  getParticipantSubmission: (id, token) => mockShiftService.getParticipantSubmission(id, token),
};
