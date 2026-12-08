package com.Juppi.serve.comum.api;

import com.Juppi.serve.comum.dominio.CodigoErro;
import com.Juppi.serve.comum.dominio.FalhaNegocio;

import org.springframework.security.core.Authentication;

import java.util.UUID;

public final class AtorAutenticado {
    private AtorAutenticado() {}

    public static UUID id(Authentication autenticacao) {
        if (autenticacao == null || !(autenticacao.getPrincipal() instanceof UUID usuario))
            throw new FalhaNegocio(CodigoErro.CREDENCIAIS_INVALIDAS, "Autenticação necessária.");
        return usuario;
    }

    public static String token(String cabecalho) {
        FalhaNegocio.exigir(
                cabecalho != null && cabecalho.startsWith("Bearer "),
                CodigoErro.ENTRADA_INVALIDA,
                "Token não informado.");
        return cabecalho.substring(7);
    }
}
