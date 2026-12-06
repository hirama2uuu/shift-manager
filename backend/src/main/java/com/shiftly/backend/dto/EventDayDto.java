package com.shiftly.backend.dto;

import java.time.LocalDate;
import java.time.LocalTime;

public record EventDayDto(int dayId, LocalDate date, LocalTime startTime, LocalTime endTime) {}
