package com.Juppi.serve.config;

import com.Juppi.serve.catalogo.aplicacao.AutorizacaoCatalogo;
import com.Juppi.serve.catalogo.aplicacao.GerenciarModalidades;
import com.Juppi.serve.catalogo.aplicacao.ServicoModalidades;
import com.Juppi.serve.catalogo.dominio.PoliticaModalidades;
import com.Juppi.serve.catalogo.dominio.RegistrarAuditoriaModalidades;
import com.Juppi.serve.catalogo.dominio.RepositorioModalidades;
import com.Juppi.serve.comum.dominio.UnidadeDeTrabalho;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class ModalidadesConfig {
    @Bean
    GerenciarModalidades gerenciarModalidades(
            RepositorioModalidades modalidades,
            AutorizacaoCatalogo autorizacao,
            RegistrarAuditoriaModalidades auditoria,
            UnidadeDeTrabalho transacoes) {
        return new ServicoModalidades(
                modalidades, autorizacao, new PoliticaModalidades(), auditoria, transacoes);
    }
}
