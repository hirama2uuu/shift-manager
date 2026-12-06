package com.shiftly.backend.dto;

import java.sql.Time;
import java.time.OffsetDateTime;
import java.util.List;

public record RecruitmentDetail(int recruitmentId, String name, String description, OffsetDateTime deadline, String status, int slotMinutes,boolean allowCrossDepartment,List<EventDayDto> days, List<DepartmentDto> departments , List<TimeSlotDto> timeSlots){
}
