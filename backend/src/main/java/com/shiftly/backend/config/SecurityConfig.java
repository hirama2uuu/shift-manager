package com.shiftly.backend.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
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


            //関数型インタフェースとは実装すべき抽象メソッドが実質的に1つだけのインターフェース
            // ラムダ式は関数型インターフェースを実装するための略記法。

            // http.sessionManagement() は関数型インターフェースを受け取る。
            // そのインターフェースの抽象メソッドの引数が session。
            // なお、関数型インターフェースの型は
            // Customizer<SessionManagementConfigurer<HttpSecurity>> であり、
            // 抽象メソッドは customize() である。
            http.sessionManagement(session ->//引数にラムダ式が来たら引数はオブジェクト確定
                    session.sessionCreationPolicy(SessionCreationPolicy.STATELESS)
                            //session	ラムダ式で受け取った設定用オブジェクト
                            //sessionCreationPolicy()	session が持つ設定用メソッド
                            //SessionCreationPolicy	Spring Securityが用意したenum（列挙型）
                            //IF_REQUIRED	enumに定義された定数
            );



            http.csrf(csrf -> csrf.disable());
            //csrfは本人が意図していない操作を実行させる攻撃
            //springsecurityでは対策がデフォがオンcookie使わないなら無効化しておかないと認証エラーになる


        return http.build();
    }
}
