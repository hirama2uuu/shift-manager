package com.shiftly.backend.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.web.SecurityFilterChain;

@Configuration
public class SecurityConfig {

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http)//HttpSecurity型はSpring Securityがあらかじめ用意している設定用クラス
        throws Exception{   //失敗したらException投げるお^^

            //http.oauth2ResourceServer()は用意されたアクセストークンの検証機能”設定”メソッド
        http.oauth2ResourceServer(oauth2 ->
                oauth2.jwt(Customizer.withDefaults()));//oauth2は仮置きの引数で、springbootg突っ込んでくれる。

            /*
            authorizeHttpRequests()	HTTPリクエストのアクセス許可を設定する
            requestMatchers()	設定の対象となるURLを指定する
            authenticated()	認証済みの利用者だけ許可する
            anyRequest()	それ以外のリクエストを対象にする
            denyAll()	アクセスを拒否する*/
            http.authorizeHttpRequests(auth -> auth
                    .requestMatchers(HttpMethod.GET,//getだけ対象
                            "/api/health",
                            "/api/recruitments",
                            "/api/public/recruitments/{id}"
                    ).permitAll()//認証なくても誰でもOK
                    .requestMatchers("/api/admin/**").authenticated()
                    .anyRequest().denyAll()//他のやつは全員アウト
            );
        return http.build();
    }
}
