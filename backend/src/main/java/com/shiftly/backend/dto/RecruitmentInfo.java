package com.shiftly.backend.dto;

import java.time.OffsetDateTime;

public record RecruitmentInfo(int recruitmentId, String name, String description, OffsetDateTime deadline, String status, int slotMinutes, boolean allowCrossDepartment) {
}
