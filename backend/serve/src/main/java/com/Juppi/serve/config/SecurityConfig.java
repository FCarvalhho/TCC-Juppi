package com.Juppi.serve.config;

import com.Juppi.serve.comum.dominio.CodigoErro;
import com.Juppi.serve.comum.dominio.FalhaNegocio;
import com.Juppi.serve.identidade.api.FiltroSessao;
import com.Juppi.serve.identidade.aplicacao.GerenciarSessoes;

import io.swagger.v3.oas.annotations.enums.SecuritySchemeType;
import io.swagger.v3.oas.annotations.security.SecurityScheme;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;
import org.springframework.web.servlet.HandlerExceptionResolver;

import java.util.Arrays;
import java.util.List;

@Configuration
@EnableMethodSecurity
@SecurityScheme(
        name = "bearerAuth",
        type = SecuritySchemeType.HTTP,
        scheme = "bearer",
        bearerFormat = "Token opaco")
public class SecurityConfig {
    @Bean
    CorsConfigurationSource corsConfigurationSource(
            @Value("${juppi.cors.origens}") String origens) {
        var cors = new CorsConfiguration();
        cors.setAllowedOrigins(
                Arrays.stream(origens.split(","))
                        .map(String::trim)
                        .filter(s -> !s.isEmpty())
                        .toList());
        cors.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        cors.setAllowedHeaders(List.of("Authorization", "Content-Type", "Idempotency-Key"));
        cors.setAllowCredentials(false);
        var fonte = new UrlBasedCorsConfigurationSource();
        fonte.registerCorsConfiguration("/**", cors);
        return fonte;
    }

    @Bean
    SecurityFilterChain securityFilterChain(
            HttpSecurity http,
            GerenciarSessoes sessoes,
            @Qualifier("corsConfigurationSource") CorsConfigurationSource cors,
            @Qualifier("handlerExceptionResolver") HandlerExceptionResolver erros)
            throws Exception {
        http.csrf(AbstractHttpConfigurer::disable)
                .httpBasic(AbstractHttpConfigurer::disable)
                .formLogin(AbstractHttpConfigurer::disable)
                .cors(c -> c.configurationSource(cors))
                .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(a ->
                        a.requestMatchers(HttpMethod.OPTIONS, "/**")
                                .permitAll()
                                .requestMatchers(
                                        HttpMethod.POST,
                                        "/api/v1/autenticacao/cadastro-atleta",
                                        "/api/v1/autenticacao/cadastro-proprietario",
                                        "/api/v1/autenticacao/login",
                                        "/api/v1/autenticacao/recuperar-senha",
                                        "/api/v1/autenticacao/redefinir-senha",
                                        "/api/v1/webhooks/asaas")
                                .permitAll()
                                .requestMatchers(
                                        HttpMethod.GET,
                                        "/api/v1/saude",
                                        "/api/v1/catalogo/esportes",
                                        "/api/v1/catalogo/modalidades",
                                        "/api/v1/catalogo/busca",
                                        "/api/v1/catalogo/quadras-disponiveis",
                                        "/api/v1/catalogo/arenas",
                                        "/api/v1/catalogo/arenas/*",
                                        "/api/v1/catalogo/arenas/*/quadras",
                                        "/api/v1/catalogo/arenas/*/foto",
                                        "/api/v1/catalogo/quadras/*/foto",
                                        "/api/v1/catalogo/quadras/*/disponibilidade",
                                        "/api/v1/catalogo/arenas/*/avaliacoes",
                                        "/api/v1/catalogo/quadras/*/avaliacoes",
                                        "/api/v1/catalogo/arenas/*/reputacao",
                                        "/api/v1/catalogo/quadras/*/reputacao",
                                        "/v3/api-docs/**",
                                        "/swagger-ui/**",
                                        "/swagger-ui.html")
                                .permitAll()
                                .anyRequest()
                                .authenticated())
                .exceptionHandling(e ->
                        e.authenticationEntryPoint((req, res, erro) ->
                                        erros.resolveException(
                                                req,
                                                res,
                                                null,
                                                new FalhaNegocio(
                                                        CodigoErro.CREDENCIAIS_INVALIDAS,
                                                        "Autenticação necessária.")))
                                .accessDeniedHandler((req, res, erro) ->
                                        erros.resolveException(
                                                req,
                                                res,
                                                null,
                                                new FalhaNegocio(
                                                        CodigoErro.ACESSO_NEGADO,
                                                        "Você não tem permissão para esta"
                                                                + " operação."))))
                .addFilterBefore(
                        new FiltroSessao(sessoes, erros),
                        UsernamePasswordAuthenticationFilter.class);
        return http.build();
    }
}
