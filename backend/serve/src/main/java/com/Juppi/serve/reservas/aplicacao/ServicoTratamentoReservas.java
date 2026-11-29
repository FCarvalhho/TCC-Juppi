package com.Juppi.serve.reservas.aplicacao;

import static com.Juppi.serve.comum.dominio.CodigoErro.*;
import static com.Juppi.serve.comum.dominio.FalhaNegocio.exigir;

import com.Juppi.serve.catalogo.aplicacao.AutorizacaoCatalogo;
import com.Juppi.serve.catalogo.dominio.*;
import com.Juppi.serve.comum.dominio.*;
import com.Juppi.serve.financeiro.dominio.*;
import com.Juppi.serve.reservas.dominio.*;

import java.math.BigDecimal;
import java.time.*;
import java.util.*;

public final class ServicoTratamentoReservas implements GerenciarTratamentoReservas {
    private final RepositorioReservas reservas;
    private final RepositorioQuadras quadras;
    private final RepositorioAgenda agenda;
    private final RepositorioConfiguracaoReservas configuracoes;
    private final RepositorioTratamentoReservas tratamentos;
    private final RepositorioBeneficios beneficios;
    private final RepositorioCheckouts checkouts;
    private final AutorizacaoCatalogo autorizacao;
    private final PoliticaAgenda politica;
    private final UnidadeDeTrabalho transacoes;
    private final Clock relogio;

    public ServicoTratamentoReservas(
            RepositorioReservas reservas,
            RepositorioQuadras quadras,
            RepositorioAgenda agenda,
            RepositorioConfiguracaoReservas configuracoes,
            RepositorioTratamentoReservas tratamentos,
            RepositorioBeneficios beneficios,
            RepositorioCheckouts checkouts,
            AutorizacaoCatalogo autorizacao,
            PoliticaAgenda politica,
            UnidadeDeTrabalho transacoes,
            Clock relogio) {
        this.reservas = reservas;
        this.quadras = quadras;
        this.agenda = agenda;
        this.configuracoes = configuracoes;
        this.tratamentos = tratamentos;
        this.beneficios = beneficios;
        this.checkouts = checkouts;
        this.autorizacao = autorizacao;
        this.politica = politica;
        this.transacoes = transacoes;
        this.relogio = relogio;
    }

    public CancelamentoArena cancelarArena(
            UUID responsavel, UUID id, DadosCancelamentoArena dados) {
        exigir(
                dados != null
                        && dados.motivo() != null
                        && !dados.motivo().isBlank()
                        && dados.motivo().length() <= 1000,
                ENTRADA_INVALIDA,
                "Informe o motivo do cancelamento.");
        return transacoes.executar(() -> {
            var conhecida = obter(id);
            autorizacao.arenaDoUsuario(responsavel, conhecida.arenaId());
            var reserva = bloquear(id, null);
            var anterior = tratamentos.buscar(id);
            if (anterior.isPresent()) return anterior.get();
            exigir(
                    reserva.modalidadeReserva() == ModalidadeReserva.ONLINE
                            && reserva.status() == StatusReserva.CONFIRMADA
                            && relogio.instant().isBefore(reserva.inicio()),
                    CONFLITO,
                    "Cancele somente reserva online confirmada, antes do início.");
            exigir(
                    checkouts.porReserva(id).isPresent(),
                    CONFLITO,
                    "Reserva fora do fluxo integral do MVP.");
            boolean proxima =
                    !relogio.instant().isBefore(reserva.inicio().minus(Duration.ofHours(6)));
            if (proxima)
                exigir(
                        dados.percentualBeneficio() != null
                                && dados.percentualBeneficio().compareTo(new BigDecimal("25")) >= 0
                                && dados.percentualBeneficio().compareTo(new BigDecimal("100")) <= 0
                                && dados.percentualBeneficio().scale() <= 2,
                        ENTRADA_INVALIDA,
                        "Para cancelar até seis horas antes, informe benefício de 25% a 100%.");
            int semanas = dados.validadeSemanas() == null ? 4 : dados.validadeSemanas();
            exigir(
                    semanas >= 1 && semanas <= 4,
                    ENTRADA_INVALIDA,
                    "Validade de uma a quatro semanas.");
            tratamentos.cancelar(
                    responsavel,
                    id,
                    new DadosCancelamentoArena(
                            dados.motivo().strip(),
                            proxima ? dados.percentualBeneficio() : null,
                            semanas));
            return tratamentos.buscar(id).orElseThrow();
        });
    }

    public CancelamentoArena consultar(UUID usuario, UUID id) {
        var r = obter(id);
        if (!Objects.equals(r.atletaId(), usuario))
            autorizacao.arenaDoUsuario(usuario, r.arenaId());
        return tratamentos
                .buscar(id)
                .orElseThrow(() -> FalhaNegocio.naoEncontrado("Cancelamento da arena"));
    }

    public CancelamentoArena escolherReembolso(UUID atleta, UUID id) {
        exigirTitular(atleta, obter(id));
        return transacoes.executar(() -> {
            bloquear(id, null);
            var c = consultar(atleta, id);
            if (c.decisao() == DecisaoCancelamentoArena.REEMBOLSO) return c;
            validarEscolha(c);
            tratamentos.escolherReembolso(id, atleta, false);
            checkouts.solicitarReembolsoIntegral(id);
            return tratamentos.buscar(id).orElseThrow();
        });
    }

    public CheckoutReserva remarcar(UUID atleta, UUID id, UUID novaQuadra, OffsetDateTime inicio) {
        exigir(
                novaQuadra != null && inicio != null,
                ENTRADA_INVALIDA,
                "Informe o novo espaço e início.");
        var original = obter(id);
        exigirTitular(atleta, original);
        var destino =
                quadras.buscarContexto(novaQuadra)
                        .orElseThrow(() -> FalhaNegocio.naoEncontrado("Quadra"));
        exigir(
                destino.arenaId().equals(original.arenaId()),
                CONFLITO,
                "Escolha espaço na mesma arena.");
        return transacoes.executar(() -> {
            var r = bloquear(id, novaQuadra);
            var c = consultar(atleta, id);
            if (c.decisao() == DecisaoCancelamentoArena.REMARCADA) {
                var anterior = checkouts.porReserva(c.novaReservaId()).orElseThrow();
                exigir(
                        anterior.reserva().quadraId().equals(novaQuadra)
                                && anterior.reserva().inicio().equals(inicio.toInstant()),
                        CONFLITO,
                        "A reserva já foi remarcada para outro intervalo.");
                return anterior;
            }
            validarEscolha(c);
            var q =
                    quadras.buscarContexto(novaQuadra)
                            .orElseThrow(() -> FalhaNegocio.naoEncontrado("Quadra"));
            exigir(
                    q.arenaId().equals(r.arenaId()) && q.disponivel(),
                    CONFLITO,
                    "Escolha espaço disponível na mesma arena.");
            exigir(
                    quadras.modalidadeDisponivel(q.id(), r.esporteId()),
                    CONFLITO,
                    "A nova quadra deve oferecer a mesma modalidade.");
            var duracao = Duration.between(r.inicio(), r.fim());
            politica.validarSolicitacao(inicio, q.fuso(), agenda.funcionamento(q.id()), duracao);
            new PoliticaPagamentoOnline()
                    .validarAntecedencia(
                            relogio.instant(),
                            inicio.toInstant(),
                            configuracoes.buscar(q.arenaId()).antecedenciaMinutos());
            exigir(
                    agenda.ocupacoes(q.id(), inicio.toInstant(), inicio.plus(duracao).toInstant())
                            .isEmpty(),
                    CONFLITO,
                    "Novo intervalo ocupado.");
            UUID checkout = tratamentos.remarcar(id, novaQuadra, inicio, atleta);
            return checkouts.buscar(checkout).orElseThrow();
        });
    }

    public List<BeneficioReserva> beneficios(UUID atleta, int pagina) {
        return beneficios.listar(atleta, new Paginacao(pagina));
    }

    public void processarPrazos() {
        for (var id : tratamentos.escolhasVencidas())
            transacoes.executar(() -> {
                bloquear(id, null);
                var c = tratamentos.buscar(id).orElseThrow();
                if (c.decisao() == DecisaoCancelamentoArena.AGUARDANDO
                        && !relogio.instant().isBefore(c.prazoEscolha())) {
                    tratamentos.escolherReembolso(id, null, true);
                    checkouts.solicitarReembolsoIntegral(id);
                }
                return null;
            });
    }

    private void validarEscolha(CancelamentoArena c) {
        exigir(
                c.decisao() == DecisaoCancelamentoArena.AGUARDANDO
                        && relogio.instant().isBefore(c.prazoEscolha()),
                CONFLITO,
                "Escolha encerrada ou prazo de sete dias expirado.");
    }

    private Reserva bloquear(UUID id, UUID destino) {
        var r = obter(id);
        var ids = new ArrayList<UUID>();
        ids.add(r.quadraId());
        if (destino != null) ids.add(destino);
        for (var q : ids.stream().distinct().sorted().toList())
            quadras.bloquear(q).orElseThrow(() -> FalhaNegocio.naoEncontrado("Quadra"));
        return reservas.bloquear(id).orElseThrow(() -> FalhaNegocio.naoEncontrado("Reserva"));
    }

    private Reserva obter(UUID id) {
        return reservas.buscar(id).orElseThrow(() -> FalhaNegocio.naoEncontrado("Reserva"));
    }

    private void exigirTitular(UUID atleta, Reserva r) {
        exigir(Objects.equals(atleta, r.atletaId()), NAO_ENCONTRADO, "Reserva não encontrada.");
    }
}
