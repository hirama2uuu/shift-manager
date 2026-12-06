package com.shiftly.backend.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

import java.time.OffsetDateTime;
import java.util.List;

public record CreateRecruitmentRequest(@NotBlank String name, String description , @NotNull  OffsetDateTime deadline, @Min(1) int slotMinutes, boolean allowCrossDepartment,
                                       @Valid @NotEmpty List<CreateEventDayRequest> days, @Valid @NotEmpty List<CreateDepartmentRequest> departments) {
}
