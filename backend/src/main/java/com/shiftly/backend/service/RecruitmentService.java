package com.shiftly.backend.service;

import com.shiftly.backend.dto.*;
import com.shiftly.backend.repository.RecruitmentMapper;
import com.shiftly.backend.repository.RecruitmentWriteMapper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;

@Service
public class RecruitmentService {
    private final RecruitmentMapper mapper;
    private final RecruitmentWriteMapper writeMapper;

    public RecruitmentService(RecruitmentMapper mapper,RecruitmentWriteMapper writeMapper) {
        this.mapper = mapper;
        this.writeMapper=writeMapper;
    }


    public RecruitmentDetail getRecruitmentDetail(int id) {
        RecruitmentInfo info = mapper.findRecruitmentInfoByRecruitmentId(id);
        if(info==null)return null;

        List<EventDayDto> eventDay =mapper.findDaysByRecruitmentId(id);
        List<DepartmentDto> departments = mapper.findDepartmentsByRecruitmentId(id);
        List<TimeSlotDto> timeSlots =mapper.findTimeSlotsByRecruitmentId(id);

        return new RecruitmentDetail(info.recruitmentId(),info.name(),info.description(),info.deadline(), info.status(), info.slotMinutes(),info.allowCrossDepartment(),eventDay,departments,timeSlots);
    }

    public List<PublicRecruitmentSummary>getPublicRecruitments(){
        List<RecruitmentInfo> allInfo = mapper.findAllInfo();
        List<PublicRecruitmentSummary> publicSummary = new ArrayList<PublicRecruitmentSummary>();
        for(int i=0;i<allInfo.size();i++){
            RecruitmentInfo info =allInfo.get(i);
            int daysCount = mapper.countDaysByRecruitmentId(info.recruitmentId());
            int memberCount = mapper.countMembersByRecruitmentId(info.recruitmentId());
            LocalDate firstDay = mapper.findFirstDayByRecruitmentId(info.recruitmentId());
            PublicRecruitmentSummary summary = new PublicRecruitmentSummary(
                    info.recruitmentId(),
                    info.name(),
                    info.description(),
                    info.deadline(),
                    info.status(),
                    firstDay,
                    daysCount,
                    memberCount
            );
            publicSummary.add(summary);


        }
        return publicSummary;

    }
    @Transactional
    public int createRecruitment(CreateRecruitmentRequest request) {
        if (request.slotMinutes() <= 0) {
            throw new IllegalArgumentException("時間枠は1分以上にしてください");
        }
        for (CreateEventDayRequest day : request.days()) {
            if (!day.startTime().isBefore(day.endTime())) {
                throw new IllegalArgumentException(
                        "終了時刻は開始時刻より後にしてください"
                );
            }
        }
        int recruitmentId = writeMapper.writeRecruitmentByrequest(request);
        List<Integer> departmentIds = new ArrayList<>();

        for(int i=0;i<request.departments().size();i++){

            departmentIds.add(writeMapper.insertDepartment(recruitmentId,request.departments().get(i)));

        }

        for(int i=0;i<request.days().size();i++){
            int dayId = writeMapper.insertEventDay(recruitmentId,request.days().get(i));
            LocalTime time = request.days().get(i).startTime();
            while(Duration.between(time, request.days().get(i).endTime()).toMinutes() >= request.slotMinutes()){
                int timeslotId=writeMapper.insertTimeSlot(recruitmentId, dayId, time);
                for (int j = 0; j < departmentIds.size(); j++) {
                    writeMapper.insertWorkSlot(
                            recruitmentId,
                            departmentIds.get(j),
                            timeslotId,
                            request.departments().get(j).defaultRequiredMembers()
                    );
                }
                time = time.plusMinutes(request.slotMinutes());
            }

        }

        return recruitmentId;
    }


}

