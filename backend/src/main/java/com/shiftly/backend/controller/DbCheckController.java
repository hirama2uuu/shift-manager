package com.shiftly.backend.controller;


import com.shiftly.backend.repository.DbCheckMapper;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class DbCheckController {
    private final DbCheckMapper mapper;


    public DbCheckController(DbCheckMapper mapper) {
        this.mapper = mapper;
    }

    @GetMapping("/db-check")
    public int dbConnect(){
        return this.mapper.checkConnection();
    }


}
