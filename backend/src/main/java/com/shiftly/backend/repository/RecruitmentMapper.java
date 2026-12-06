package com.shiftly.backend.repository;

import com.shiftly.backend.dto.*;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;

import java.time.LocalDate;
import java.util.List;

@Mapper
public interface RecruitmentMapper {

    @Select("SELECT recruitment_id,name,status FROM shift_recruitments ORDER BY recruitment_id")
    List<RecruitmentSummary> findAll();

    @Select("SELECT recruitment_id,name,status FROM shift_recruitments WHERE recruitment_id = #{id}")
    RecruitmentSummary findById(@Param("id") int id);

    @Select(
            "SELECT day_id,date,start_time,end_time " +
                    "FROM event_day WHERE recruitment_id =#{recruitmentId} " +
                    "ORDER BY date,start_time;"
    )
    List<EventDayDto> findDaysByRecruitmentId(@Param("recruitmentId") int recruitmentId);

    @Select("SELECT department_id,name FROM departments WHERE recruitment_id=#{recruitmentId} ORDER BY department_id")
    List<DepartmentDto> findDepartmentsByRecruitmentId(@Param("recruitmentId") int recruitmentId);

    @Select("SELECT time_slot_id,day_id,start_time FROM time_slots WHERE recruitment_id = #{recruitmentId} ORDER BY day_id,start_time")
    List<TimeSlotDto> findTimeSlotsByRecruitmentId(@Param("recruitmentId")int recruitmentId);

    @Select("SELECT recruitment_id,name,description,deadline,status,slot_minutes,allow_cross_department FROM shift_recruitments WHERE recruitment_id=#{recruitmentId} ORDER BY recruitment_id")
    RecruitmentInfo findRecruitmentInfoByRecruitmentId(@Param("recruitmentId")int recruitmentId);

    @Select("SELECT COUNT(*) FROM event_day WHERE recruitment_id = #{recruitmentId}")
    int countDaysByRecruitmentId(@Param("recruitmentId")int recruitmentId);

    @Select("SELECT MIN(date) FROM event_day WHERE recruitment_id=#{recruitmentId}")
    LocalDate findFirstDayByRecruitmentId(@Param("recruitmentId")int recruitmentId);

    @Select("SELECT COUNT(*) FROM members WHERE recruitment_id = #{recruitmentId}")
    int countMembersByRecruitmentId(@Param("recruitmentId")int recruitmentId);


    @Select("SELECT recruitment_id,name,description,deadline,status,slot_minutes,allow_cross_department FROM shift_recruitments ORDER BY recruitment_id")
    List<RecruitmentInfo> findAllInfo();
}
