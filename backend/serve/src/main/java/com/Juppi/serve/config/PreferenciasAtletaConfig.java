package com.Juppi.serve.config;

import com.Juppi.serve.comum.dominio.UnidadeDeTrabalho;
import com.Juppi.serve.identidade.aplicacao.*;
import com.Juppi.serve.identidade.dominio.*;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class PreferenciasAtletaConfig {
    @Bean
    GerenciarPreferenciasAtleta gerenciarPreferenciasAtleta(
            RepositorioPreferenciasAtleta preferencias,
            RepositorioPerfis perfis,
            RepositorioContas contas,
            ValidarModalidadesInteresse modalidades,
            RegistrarAuditoriaPerfil auditoria,
            UnidadeDeTrabalho transacoes) {
        return new ServicoPreferenciasAtleta(
                preferencias, perfis, contas, modalidades, auditoria, transacoes);
    }
}
