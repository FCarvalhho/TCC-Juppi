package com.Juppi.serve.identidade.api;

import com.Juppi.serve.identidade.aplicacao.GerenciarSessoes;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;
import org.springframework.web.servlet.HandlerExceptionResolver;

import java.io.IOException;

public class FiltroSessao extends OncePerRequestFilter {
    private final GerenciarSessoes sessoes;
    private final HandlerExceptionResolver erros;

    public FiltroSessao(GerenciarSessoes sessoes, HandlerExceptionResolver erros) {
        this.sessoes = sessoes;
        this.erros = erros;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String cabecalho = request.getHeader("Authorization");
        try {
            if (cabecalho != null
                    && cabecalho.startsWith("Bearer ")
                    && SecurityContextHolder.getContext().getAuthentication() == null) {
                sessoes.localizar(cabecalho.substring(7))
                        .ifPresent(usuario -> {
                            var papeis =
                                    usuario.papeis().stream()
                                            .map(p ->
                                                    new SimpleGrantedAuthority("ROLE_" + p.name()))
                                            .toList();
                            SecurityContextHolder.getContext()
                                    .setAuthentication(
                                            new UsernamePasswordAuthenticationToken(
                                                    usuario.id(), null, papeis));
                        });
            }
        } catch (RuntimeException erro) {
            erros.resolveException(request, response, null, erro);
            return;
        }
        chain.doFilter(request, response);
    }
}
