package com.Juppi.serve.config;

import com.Juppi.serve.catalogo.aplicacao.AutorizacaoCatalogo;
import com.Juppi.serve.catalogo.aplicacao.GerenciarFotosCatalogo;
import com.Juppi.serve.catalogo.aplicacao.ServicoFotosCatalogo;
import com.Juppi.serve.catalogo.dominio.RegistrarAuditoriaCatalogo;
import com.Juppi.serve.catalogo.dominio.RepositorioFotosCatalogo;
import com.Juppi.serve.catalogo.dominio.ValidarFotoCatalogo;
import com.Juppi.serve.comum.dominio.UnidadeDeTrabalho;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class FotosCatalogoConfig {
    @Bean
    GerenciarFotosCatalogo gerenciarFotosCatalogo(
            RepositorioFotosCatalogo fotos,
            AutorizacaoCatalogo autorizacao,
            ValidarFotoCatalogo validacao,
            RegistrarAuditoriaCatalogo auditoria,
            UnidadeDeTrabalho transacoes) {
        return new ServicoFotosCatalogo(fotos, autorizacao, validacao, auditoria, transacoes);
    }
}
