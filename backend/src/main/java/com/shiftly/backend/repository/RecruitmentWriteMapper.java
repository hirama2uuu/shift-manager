package com.shiftly.backend.repository;

import com.shiftly.backend.dto.CreateDepartmentRequest;
import com.shiftly.backend.dto.CreateEventDayRequest;
import com.shiftly.backend.dto.CreateRecruitmentRequest;
import org.apache.ibatis.annotations.Insert;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;

import java.time.LocalTime;
import java.util.UUID;

@Mapper
public interface RecruitmentWriteMapper {

    @Select(value="INSERT INTO shift_recruitments(name,description,deadline,status,slot_minutes,allow_cross_department) VALUES(#{request.name},#{request.description},#{request.deadline},'OPEN',#{request.slotMinutes},#{request.allowCrossDepartment}) RETURNING recruitment_id",affectData = true)
    int writeRecruitmentByrequest(@Param("request") CreateRecruitmentRequest request);

    @Select(value="INSERT INTO event_day(recruitment_id,date,start_time,end_time) VALUES(#{recruitmentId},#{day.date},#{day.startTime},#{day.endTime} )RETURNING day_id",affectData = true)
    int  insertEventDay(@Param("recruitmentId")int recruitmentId,@Param("day")CreateEventDayRequest day);

    @Select(value="INSERT INTO departments(recruitment_id,name) VALUES(#{recruitmentId},#{department.name}) RETURNING department_id",affectData = true)
    int insertDepartment(@Param("recruitmentId")int recruitmentId,@Param("department") CreateDepartmentRequest department);

    @Select(value = "INSERT INTO time_slots(recruitment_id,day_id,start_time) VALUES(#{recruitmentId},#{dayId},#{startTime}) RETURNING time_slot_id",affectData = true)
    int insertTimeSlot(@Param("recruitmentId") int recruitmentId, @Param("dayId")int dayId, @Param("startTime")LocalTime startTime);


    @Insert("INSERT INTO work_slots (recruitment_id, department_id, time_slot_id, required_members, required_leaders)VALUES(#{recruitmentId}, #{departmentId}, #{timeSlotId}, #{requiredMembers}, 0)")
    int insertWorkSlot(@Param("recruitmentId") int recruitmentId,@Param("departmentId") int departmentId, @Param("timeSlotId") int timeSlotId, @Param("requiredMembers") int requiredMembers);

    @Insert("INSERT INTO recruitment_admins (recruitment_id,user_id) VALUES(#{recruitmentId},#{userId})")
    int insertRecruitAdmin(@Param("recruitmentId")int recruitmentId,@Param("userId") UUID userId);

}
