package com.shiftly.backend.repository;

import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Select;

@Mapper
public interface DbCheckMapper {

    @Select("SELECT 1")
    int checkConnection();
}

