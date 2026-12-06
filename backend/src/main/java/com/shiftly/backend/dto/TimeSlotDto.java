package com.shiftly.backend.dto;

import java.time.LocalTime;

public record TimeSlotDto(int timeSlotId, int dayId, LocalTime startTime) {
}
