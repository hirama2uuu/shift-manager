package com.shiftly.backend.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;

public record CreateDepartmentRequest(@NotBlank String name, @Min(0) int defaultRequiredMembers) {
}
