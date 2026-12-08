package com.Juppi.serve.config;

import com.Juppi.serve.administracao.aplicacao.AdministrarCatalogo;
import com.Juppi.serve.administracao.aplicacao.InicializarAdministrador;
import com.Juppi.serve.administracao.aplicacao.ServicoAdministracao;
import com.Juppi.serve.administracao.aplicacao.ServicoAdministradorInicial;
import com.Juppi.serve.catalogo.aplicacao.AutorizacaoCatalogo;
import com.Juppi.serve.catalogo.aplicacao.BuscarQuadras;
import com.Juppi.serve.catalogo.aplicacao.ConsultarCatalogo;
import com.Juppi.serve.catalogo.aplicacao.ConsultarDisponibilidade;
import com.Juppi.serve.catalogo.aplicacao.GerenciarArenas;
import com.Juppi.serve.catalogo.aplicacao.GerenciarCicloCatalogo;
import com.Juppi.serve.catalogo.aplicacao.GerenciarFuncionamento;
import com.Juppi.serve.catalogo.aplicacao.GerenciarQuadras;
import com.Juppi.serve.catalogo.aplicacao.ServicoBuscaQuadras;
import com.Juppi.serve.catalogo.aplicacao.ServicoCicloCatalogo;
import com.Juppi.serve.catalogo.aplicacao.ServicoConsultaCatalogo;
import com.Juppi.serve.catalogo.aplicacao.ServicoDisponibilidade;
import com.Juppi.serve.catalogo.aplicacao.ServicoFuncionamento;
import com.Juppi.serve.catalogo.aplicacao.ServicoGestaoArenas;
import com.Juppi.serve.catalogo.aplicacao.ServicoGestaoQuadras;
import com.Juppi.serve.catalogo.dominio.ConsultarPendenciasCatalogo;
import com.Juppi.serve.catalogo.dominio.DesativarArenasDoProprietario;
import com.Juppi.serve.catalogo.dominio.PoliticaAgenda;
import com.Juppi.serve.catalogo.dominio.PoliticaCatalogo;
import com.Juppi.serve.catalogo.dominio.RegistrarAuditoriaCatalogo;
import com.Juppi.serve.catalogo.dominio.RepositorioAgenda;
import com.Juppi.serve.catalogo.dominio.RepositorioArenas;
import com.Juppi.serve.catalogo.dominio.RepositorioBuscaQuadras;
import com.Juppi.serve.catalogo.dominio.RepositorioQuadras;
import com.Juppi.serve.comum.dominio.UnidadeDeTrabalho;
import com.Juppi.serve.identidade.aplicacao.Autenticar;
import com.Juppi.serve.identidade.aplicacao.CadastrarUsuarios;
import com.Juppi.serve.identidade.aplicacao.DesativarPerfis;
import com.Juppi.serve.identidade.aplicacao.GerenciarPerfis;
import com.Juppi.serve.identidade.aplicacao.GerenciarSessoes;
import com.Juppi.serve.identidade.aplicacao.ServicoAutenticacao;
import com.Juppi.serve.identidade.aplicacao.ServicoCadastro;
import com.Juppi.serve.identidade.aplicacao.ServicoDesativacaoPerfis;
import com.Juppi.serve.identidade.aplicacao.ServicoPerfis;
import com.Juppi.serve.identidade.aplicacao.ServicoSessoes;
import com.Juppi.serve.identidade.dominio.CifradorSenha;
import com.Juppi.serve.identidade.dominio.ConsultarPendenciasPerfil;
import com.Juppi.serve.identidade.dominio.GeradorToken;
import com.Juppi.serve.identidade.dominio.PoliticaCadastro;
import com.Juppi.serve.identidade.dominio.PoliticaPerfis;
import com.Juppi.serve.identidade.dominio.RegistrarAuditoriaPerfil;
import com.Juppi.serve.identidade.dominio.RepositorioContas;
import com.Juppi.serve.identidade.dominio.RepositorioIdentidade;
import com.Juppi.serve.identidade.dominio.RepositorioPerfis;
import com.Juppi.serve.identidade.dominio.RepositorioSessoes;
import com.Juppi.serve.identidade.dominio.RevogarSessoesDoUsuario;
import com.Juppi.serve.reservas.aplicacao.ConsultarReservas;
import com.Juppi.serve.reservas.aplicacao.ExpirarReservas;
import com.Juppi.serve.reservas.aplicacao.ServicoConsultaReservas;
import com.Juppi.serve.reservas.aplicacao.ServicoExpiracaoReservas;
import com.Juppi.serve.reservas.dominio.RepositorioReservas;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.time.Clock;
import java.time.Duration;

@Configuration
public class AplicacaoConfig {
    @Bean
    Clock relogio() {
        return Clock.systemUTC();
    }

    @Bean
    PoliticaAgenda politicaAgenda(Clock relogio) {
        return new PoliticaAgenda(relogio);
    }

    @Bean
    PoliticaCadastro politicaCadastro(Clock relogio) {
        return new PoliticaCadastro(relogio);
    }

    @Bean
    AutorizacaoCatalogo autorizacaoCatalogo(RepositorioArenas a, RepositorioQuadras q) {
        return new AutorizacaoCatalogo(a, q);
    }

    @Bean
    ConsultarCatalogo consultarCatalogo(RepositorioArenas a, RepositorioQuadras q) {
        return new ServicoConsultaCatalogo(a, q);
    }

    @Bean
    PoliticaCatalogo politicaCatalogo() {
        return new PoliticaCatalogo();
    }

    @Bean
    GerenciarArenas gerenciarArenas(
            RepositorioArenas arenas,
            RepositorioIdentidade identidade,
            AutorizacaoCatalogo autorizacao,
            UnidadeDeTrabalho transacoes,
            PoliticaCatalogo politica,
            ConsultarPendenciasCatalogo pendencias,
            RegistrarAuditoriaCatalogo auditoria) {
        return new ServicoGestaoArenas(
                arenas, identidade, autorizacao, transacoes, politica, pendencias, auditoria);
    }

    @Bean
    GerenciarQuadras gerenciarQuadras(
            RepositorioQuadras quadras,
            AutorizacaoCatalogo autorizacao,
            UnidadeDeTrabalho transacoes,
            PoliticaCatalogo politica,
            ConsultarPendenciasCatalogo pendencias,
            RegistrarAuditoriaCatalogo auditoria) {
        return new ServicoGestaoQuadras(
                quadras, autorizacao, transacoes, politica, pendencias, auditoria);
    }

    @Bean
    GerenciarCicloCatalogo gerenciarCicloCatalogo(
            RepositorioArenas arenas,
            RepositorioQuadras quadras,
            AutorizacaoCatalogo autorizacao,
            ConsultarPendenciasCatalogo pendencias,
            RegistrarAuditoriaCatalogo auditoria,
            UnidadeDeTrabalho transacoes) {
        return new ServicoCicloCatalogo(
                arenas, quadras, autorizacao, pendencias, auditoria, transacoes);
    }

    @Bean
    GerenciarFuncionamento gerenciarFuncionamento(
            RepositorioAgenda agenda,
            AutorizacaoCatalogo autorizacao,
            PoliticaAgenda politica,
            UnidadeDeTrabalho transacoes,
            RegistrarAuditoriaCatalogo auditoria) {
        return new ServicoFuncionamento(agenda, autorizacao, politica, transacoes, auditoria);
    }

    @Bean
    ConsultarDisponibilidade consultarDisponibilidade(
            RepositorioQuadras q,
            RepositorioAgenda a,
            PoliticaAgenda p,
            com.Juppi.serve.reservas.dominio.RepositorioConfiguracaoReservas configuracoes) {
        return new ServicoDisponibilidade(q, a, p, configuracoes);
    }

    @Bean
    BuscarQuadras buscarQuadras(RepositorioBuscaQuadras b) {
        return new ServicoBuscaQuadras(b);
    }

    @Bean
    CadastrarUsuarios cadastrarUsuarios(
            RepositorioIdentidade i, CifradorSenha s, PoliticaCadastro p, UnidadeDeTrabalho t) {
        return new ServicoCadastro(i, s, p, t);
    }

    @Bean
    PoliticaPerfis politicaPerfis() {
        return new PoliticaPerfis();
    }

    @Bean
    GerenciarPerfis gerenciarPerfis(
            RepositorioIdentidade usuarios,
            RepositorioPerfis perfis,
            RepositorioContas contas,
            RegistrarAuditoriaPerfil auditoria,
            PoliticaCadastro politicaCadastro,
            PoliticaPerfis politicaEdicao,
            UnidadeDeTrabalho transacoes) {
        return new ServicoPerfis(
                usuarios, perfis, contas, auditoria, politicaCadastro, politicaEdicao, transacoes);
    }

    @Bean
    DesativarPerfis desativarPerfis(
            RepositorioPerfis perfis,
            RepositorioContas contas,
            ConsultarPendenciasPerfil pendencias,
            RevogarSessoesDoUsuario sessoes,
            RegistrarAuditoriaPerfil auditoria,
            DesativarArenasDoProprietario arenas,
            UnidadeDeTrabalho transacoes) {
        return new ServicoDesativacaoPerfis(
                perfis, contas, pendencias, sessoes, auditoria, arenas, transacoes);
    }

    @Bean
    GerenciarSessoes gerenciarSessoes(
            RepositorioSessoes s,
            GeradorToken g,
            Clock r,
            @Value("${juppi.autenticacao.horas-sessao:168}") int horas) {
        if (horas < 1 || horas > 720)
            throw new IllegalArgumentException("A sessão deve durar de 1 a 720 horas.");
        return new ServicoSessoes(s, g, r, Duration.ofHours(horas));
    }

    @Bean
    Autenticar autenticar(
            RepositorioIdentidade i,
            GerenciarSessoes s,
            CifradorSenha c,
            PoliticaCadastro p,
            UnidadeDeTrabalho t,
            Clock r) {
        return new ServicoAutenticacao(i, s, c, p, t, r);
    }

    @Bean
    AdministrarCatalogo administrarCatalogo(
            RepositorioIdentidade i,
            RepositorioArenas a,
            RepositorioQuadras q,
            UnidadeDeTrabalho t,
            Clock r) {
        return new ServicoAdministracao(i, a, q, t, r);
    }

    @Bean
    InicializarAdministrador inicializarAdministrador(
            RepositorioIdentidade i, CifradorSenha c, PoliticaCadastro p, UnidadeDeTrabalho t) {
        return new ServicoAdministradorInicial(i, c, p, t);
    }

    @Bean
    ConsultarReservas consultarReservas(RepositorioReservas r, AutorizacaoCatalogo autorizacao) {
        return new ServicoConsultaReservas(r, autorizacao);
    }

    @Bean
    ExpirarReservas expirarReservas(RepositorioReservas r, UnidadeDeTrabalho t) {
        return new ServicoExpiracaoReservas(r, t);
    }
}
