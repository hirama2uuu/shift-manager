package com.shiftly.backend.controller;

import com.shiftly.backend.dto.CreateRecruitmentRequest;
import com.shiftly.backend.dto.PublicRecruitmentSummary;
import com.shiftly.backend.dto.RecruitmentDetail;
import com.shiftly.backend.dto.RecruitmentSummary;
import com.shiftly.backend.repository.RecruitmentMapper;
import com.shiftly.backend.service.RecruitmentService;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api")
public class RecruitmentController {
    private final RecruitmentMapper mapper;
    private final RecruitmentService service;

    public RecruitmentController(RecruitmentMapper mapper,RecruitmentService service) {
        this.mapper = mapper;
        this.service=service;
    }

    @GetMapping("/recruitments")
    public List<PublicRecruitmentSummary> getRecruitments() {

        return service.getPublicRecruitments();
    }

    @GetMapping("/public/recruitments/{id}")
    RecruitmentDetail getRecruitmentById(@PathVariable("id") int id) {
        RecruitmentDetail result = service.getRecruitmentDetail(id);

        if(result ==null)throw new ResponseStatusException(HttpStatus.NOT_FOUND);

        return result;
    }

    @GetMapping("/admin/me")
    public String getCurrentUser(@AuthenticationPrincipal  Jwt jwt){
        return jwt.getSubject();
    }


    @PostMapping("/admin/recruitments")
    public void createRecruitment( @RequestBody CreateRecruitmentRequest request, @AuthenticationPrincipal Jwt jwt) {
        UUID userId = UUID.fromString(jwt.getSubject());

    }




}
