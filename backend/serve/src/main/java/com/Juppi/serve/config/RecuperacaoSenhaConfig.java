package com.Juppi.serve.config;

import com.Juppi.serve.comum.dominio.UnidadeDeTrabalho;
import com.Juppi.serve.identidade.aplicacao.*;
import com.Juppi.serve.identidade.dominio.*;
import com.Juppi.serve.identidade.infraestrutura.EnvioRecuperacaoSmtp;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnMissingBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.time.Clock;
import java.time.Duration;

@Configuration
public class RecuperacaoSenhaConfig {
    @Bean
    @ConditionalOnMissingBean(EnviarRecuperacaoSenha.class)
    EnviarRecuperacaoSenha envioRecuperacao(
            @Value("${juppi.autenticacao.recuperacao.smtp-host:}") String host,
            @Value("${juppi.autenticacao.recuperacao.smtp-porta:587}") int porta,
            @Value("${juppi.autenticacao.recuperacao.smtp-usuario:}") String usuario,
            @Value("${juppi.autenticacao.recuperacao.smtp-senha:}") String senha,
            @Value("${juppi.autenticacao.recuperacao.smtp-tls:true}") boolean tls,
            @Value("${juppi.autenticacao.recuperacao.remetente:}") String remetente,
            @Value(
                            "${juppi.autenticacao.recuperacao.url-formulario:http://localhost:5173/redefinir-senha}")
                    String formulario) {
        return new EnvioRecuperacaoSmtp(host, porta, usuario, senha, tls, remetente, formulario);
    }

    @Bean
    RecuperarSenha recuperarSenha(
            RepositorioIdentidade identidade,
            RepositorioContas contas,
            RepositorioRecuperacaoSenha recuperacao,
            GeradorToken tokens,
            CifradorSenha senhas,
            EnviarRecuperacaoSenha envio,
            PoliticaCadastro politica,
            UnidadeDeTrabalho transacoes,
            Clock relogio,
            @Value("${juppi.autenticacao.recuperacao.minutos-validade:30}") int minutos) {
        return new ServicoRecuperacaoSenha(
                identidade,
                contas,
                recuperacao,
                tokens,
                senhas,
                envio,
                politica,
                transacoes,
                relogio,
                Duration.ofMinutes(minutos));
    }
}
