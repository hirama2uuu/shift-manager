package com.shiftly.backend;
import com.shiftly.backend.dto.CreateDepartmentRequest;
import com.shiftly.backend.dto.CreateEventDayRequest;
import com.shiftly.backend.dto.CreateRecruitmentRequest;
import com.shiftly.backend.dto.RecruitmentDetail;
import com.shiftly.backend.service.RecruitmentService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.time.LocalTime;
import java.time.OffsetDateTime;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;


@SpringBootTest
@Transactional
public class RecruitmentServiceTest {
    @Autowired
    RecruitmentService service;

    @Test
    void testCreateRecruitment(){
        CreateRecruitmentRequest request = new CreateRecruitmentRequest(//メソッドに渡すテストDTOを用意
                "テスト募集",
                "学祭シフト募集",
                OffsetDateTime.now().plusDays(3),
                30,
                false,
                List.of(new CreateEventDayRequest(
                        LocalDate.now().plusDays(7),
                        LocalTime.of(9,0),
                        LocalTime.of(10,0))
                ),
                List.of(new CreateDepartmentRequest("販売",2))
        );

        int id = service.createRecruitment(request);//サービス層のオブジェクトにDTOを渡す
        RecruitmentDetail detail = service.getRecruitmentDetail(id);
        assertEquals(request.name(), detail.name());
        assertEquals(1, detail.days().size());
        assertEquals(1, detail.departments().size());//(a,b)aとbが一致しているか比較
        assertEquals(2, detail.timeSlots().size());

    }

}
