package com.Juppi.serve.catalogo.aplicacao;

import static com.Juppi.serve.comum.dominio.CodigoErro.CONFLITO;
import static com.Juppi.serve.comum.dominio.FalhaNegocio.exigir;

import com.Juppi.serve.catalogo.dominio.*;
import com.Juppi.serve.comum.dominio.UnidadeDeTrabalho;

import java.util.Comparator;
import java.util.List;
import java.util.UUID;

public final class ServicoFuncionamento implements GerenciarFuncionamento {
    private final RepositorioAgenda agenda;
    private final AutorizacaoCatalogo autorizacao;
    private final PoliticaAgenda politica;
    private final UnidadeDeTrabalho transacoes;
    private final RegistrarAuditoriaCatalogo auditoria;

    public ServicoFuncionamento(
            RepositorioAgenda agenda,
            AutorizacaoCatalogo autorizacao,
            PoliticaAgenda politica,
            UnidadeDeTrabalho transacoes,
            RegistrarAuditoriaCatalogo auditoria) {
        this.agenda = agenda;
        this.autorizacao = autorizacao;
        this.politica = politica;
        this.transacoes = transacoes;
        this.auditoria = auditoria;
    }

    @Override
    public List<HorarioSemanal> consultar(UUID usuario, UUID quadra) {
        autorizacao.quadraDoUsuario(usuario, quadra);
        return agenda.funcionamento(quadra);
    }

    @Override
    public List<HorarioSemanal> substituir(
            UUID usuario, UUID quadra, List<HorarioSemanal> horarios) {
        politica.validarFuncionamento(horarios);
        var ordenados =
                horarios.stream()
                        .sorted(
                                Comparator.comparingInt(HorarioSemanal::diaDaSemana)
                                        .thenComparing(HorarioSemanal::horaInicio)
                                        .thenComparing(HorarioSemanal::horaFim))
                        .toList();
        return transacoes.executar(() -> {
            var contexto = autorizacao.quadraDoUsuario(usuario, quadra);
            autorizacao.bloquearArenaDoUsuario(usuario, contexto.arenaId());
            autorizacao.quadraDoUsuario(usuario, quadra);
            if (agenda.funcionamento(quadra).equals(ordenados)) return ordenados;
            agenda.substituirFuncionamento(quadra, ordenados);
            exigir(
                    !agenda.alteracaoAfetaCompromissos(quadra),
                    CONFLITO,
                    "O novo funcionamento excluiria um compromisso existente.");
            auditoria.registrar(
                    usuario,
                    TipoRecursoCatalogo.QUADRA,
                    quadra,
                    TipoAcaoCatalogo.ATUALIZACAO,
                    List.of("horarios"));
            return agenda.funcionamento(quadra);
        });
    }
}
