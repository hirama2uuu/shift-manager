package com.shiftly.backend.dto;

import java.time.LocalDate;
import java.time.OffsetDateTime;

public record PublicRecruitmentSummary(int recruitmentId, String name, String description , OffsetDateTime deadline, String status,
                                        LocalDate firstDay, int dayCount, int memberCount) {
}
