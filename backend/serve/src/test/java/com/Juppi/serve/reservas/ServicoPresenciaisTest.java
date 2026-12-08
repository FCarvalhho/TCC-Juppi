package com.Juppi.serve.reservas;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

import com.Juppi.serve.catalogo.aplicacao.AutorizacaoCatalogo;
import com.Juppi.serve.catalogo.dominio.*;
import com.Juppi.serve.comum.dominio.*;
import com.Juppi.serve.reservas.aplicacao.ServicoPresenciais;
import com.Juppi.serve.reservas.dominio.*;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.*;
import java.util.*;
import java.util.function.Supplier;

class ServicoPresenciaisTest {
    final UUID ator = UUID.randomUUID(),
            arena = UUID.randomUUID(),
            quadra = UUID.randomUUID(),
            id = UUID.randomUUID();
    final RepositorioPresenciais presenciais = mock(RepositorioPresenciais.class);
    final RepositorioReservas reservas = mock(RepositorioReservas.class);
    final RepositorioQuadras quadras = mock(RepositorioQuadras.class);
    final RepositorioAgenda agenda = mock(RepositorioAgenda.class);
    final AutorizacaoCatalogo autorizacao = mock(AutorizacaoCatalogo.class);
    final Clock relogio = Clock.fixed(Instant.parse("2026-11-03T12:15:37Z"), ZoneOffset.UTC);
    final BigDecimal preco = new BigDecimal("100.00");
    final OrcamentoEspaco orcamento =
            new OrcamentoEspaco(UnidadeCobranca.POR_HORA, preco, 60, preco);
    final UnidadeDeTrabalho transacoes =
            new UnidadeDeTrabalho() {
                public <T> T executar(Supplier<T> operacao) {
                    return operacao.get();
                }
            };
    ServicoPresenciais servico;

    @BeforeEach
    void preparar() {
        servico =
                new ServicoPresenciais(
                        presenciais,
                        reservas,
                        quadras,
                        agenda,
                        autorizacao,
                        new PoliticaAgenda(relogio),
                        transacoes,
                        relogio);
        when(autorizacao.bloquearQuadraDoUsuario(ator, quadra))
                .thenReturn(
                        new ContextoQuadra(
                                quadra, arena, ator, preco, ZoneId.of("America/Sao_Paulo"), true));
        when(quadras.modalidadeDisponivel(quadra, 1)).thenReturn(true);
        when(agenda.funcionamento(quadra))
                .thenReturn(
                        List.of(new HorarioSemanal(2, LocalTime.of(8, 0), LocalTime.of(22, 0))));
        when(agenda.ocupacoes(any(), any(), any())).thenReturn(List.of());
        when(presenciais.criar(eq(ator), any(), any(), eq(orcamento))).thenReturn(id);
        when(presenciais.buscar(id))
                .thenReturn(
                        Optional.of(
                                reserva(
                                        StatusReserva.CONFIRMADA,
                                        SituacaoRecebimentoPresencial.PENDENTE)));
        when(reservas.bloquear(id))
                .thenReturn(
                        Optional.of(
                                reserva(
                                                StatusReserva.CONFIRMADA,
                                                SituacaoRecebimentoPresencial.PENDENTE)
                                        .reserva()));
    }

    RegistroPresencial dados(ModoInicioPresencial modo, OffsetDateTime inicio, String cpf) {
        return new RegistroPresencial(quadra, 1, modo, inicio, null, cpf);
    }

    ReservaPresencial reserva(StatusReserva status, SituacaoRecebimentoPresencial situacao) {
        var r =
                new Reserva(
                        id,
                        quadra,
                        null,
                        arena,
                        "Arena",
                        "Quadra",
                        1,
                        relogio.instant().plusSeconds(3600),
                        relogio.instant().plusSeconds(7200),
                        "America/Sao_Paulo",
                        status,
                        ModalidadeReserva.PRESENCIAL,
                        preco,
                        relogio.instant(),
                        relogio.instant(),
                        null);
        return new ReservaPresencial(
                r,
                ator,
                relogio.instant(),
                null,
                null,
                situacao,
                situacao == SituacaoRecebimentoPresencial.RECEBIDO ? preco : null,
                situacao == SituacaoRecebimentoPresencial.RECEBIDO ? ator : null,
                null);
    }

    @Test
    void inicioImediatoUsaRelogioDoServidorESemClienteObrigatorio() {
        servico.registrar(ator, arena, dados(ModoInicioPresencial.IMEDIATO, null, null));
        verify(presenciais)
                .criar(
                        eq(ator),
                        argThat(d -> d.nomeCliente() == null && d.cpfCliente() == null),
                        eq(relogio.instant().atOffset(ZoneOffset.UTC)),
                        eq(orcamento));
    }

    @Test
    void inicioImediatoNaoAceitaHorarioForjadoPeloCliente() {
        assertThrows(
                FalhaNegocio.class,
                () ->
                        servico.registrar(
                                ator,
                                arena,
                                dados(
                                        ModoInicioPresencial.IMEDIATO,
                                        OffsetDateTime.parse("2026-11-03T08:00:00-03:00"),
                                        null)));
        verify(presenciais, never()).criar(any(), any(), any(), any());
    }

    @Test
    void reservaAgendadaRetroativaNaoGrava() {
        assertThrows(
                FalhaNegocio.class,
                () ->
                        servico.registrar(
                                ator,
                                arena,
                                dados(
                                        ModoInicioPresencial.AGENDADO,
                                        OffsetDateTime.parse("2026-11-03T08:00:00-03:00"),
                                        null)));
        verify(presenciais, never()).criar(any(), any(), any(), any());
    }

    @Test
    void fimForaDoFuncionamentoNaoPodeSerRegistrado() {
        assertThrows(
                FalhaNegocio.class,
                () ->
                        servico.registrar(
                                ator,
                                arena,
                                dados(
                                        ModoInicioPresencial.AGENDADO,
                                        OffsetDateTime.parse("2026-11-03T21:30:00-03:00"),
                                        null)));
        verify(presenciais, never()).criar(any(), any(), any(), any());
    }

    @Test
    void cpfOpcionalInvalidoNaoGrava() {
        assertThrows(
                FalhaNegocio.class,
                () ->
                        servico.registrar(
                                ator, arena, dados(ModoInicioPresencial.IMEDIATO, null, "123")));
        verify(presenciais, never()).criar(any(), any(), any(), any());
    }

    @Test
    void quadraDeOutraArenaNaoPodeSerUsadaMesmoSePertencerAoMesmoGestor() {
        assertThrows(
                FalhaNegocio.class,
                () ->
                        servico.registrar(
                                ator,
                                UUID.randomUUID(),
                                dados(ModoInicioPresencial.IMEDIATO, null, null)));
        verify(presenciais, never()).criar(any(), any(), any(), any());
    }

    @Test
    void conflitoNaoGravaReserva() {
        when(agenda.ocupacoes(any(), any(), any()))
                .thenReturn(
                        List.of(
                                new IntervaloOcupado(
                                        relogio.instant(), relogio.instant().plusSeconds(3600))));
        assertThrows(
                FalhaNegocio.class,
                () ->
                        servico.registrar(
                                ator, arena, dados(ModoInicioPresencial.IMEDIATO, null, null)));
        verify(presenciais, never()).criar(any(), any(), any(), any());
    }

    @Test
    void recebimentoParcialNaoGrava() {
        assertThrows(FalhaNegocio.class, () -> servico.receber(ator, id, new BigDecimal("50")));
        verify(presenciais, never()).receber(any(), any(), any());
    }

    @Test
    void recebimentoRepetidoNaoDuplicaLancamento() {
        when(presenciais.buscar(id))
                .thenReturn(
                        Optional.of(
                                reserva(
                                        StatusReserva.CONFIRMADA,
                                        SituacaoRecebimentoPresencial.RECEBIDO)));
        servico.receber(ator, id, preco);
        verify(presenciais, never()).receber(any(), any(), any());
    }

    @Test
    void cancelarReservaRecebidaPreservaRegistroFinanceiro() {
        when(presenciais.buscar(id))
                .thenReturn(
                        Optional.of(
                                reserva(
                                        StatusReserva.CONFIRMADA,
                                        SituacaoRecebimentoPresencial.RECEBIDO)));
        servico.cancelar(ator, id, "Cancelamento");
        verify(presenciais).cancelar(id, ator, "Cancelamento");
        verify(presenciais, never()).receber(any(), any(), any());
        var ordem = inOrder(autorizacao, reservas);
        ordem.verify(autorizacao).bloquearQuadraDoUsuario(ator, quadra);
        ordem.verify(reservas).bloquear(id);
    }

    @Test
    void cancelamentoRepetidoNaoDuplicaEvento() {
        when(presenciais.buscar(id))
                .thenReturn(
                        Optional.of(
                                reserva(
                                        StatusReserva.CANCELADA_PELO_PROPRIETARIO,
                                        SituacaoRecebimentoPresencial.PENDENTE)));
        servico.cancelar(ator, id, "Repetição");
        verify(presenciais, never()).cancelar(any(), any(), any());
    }
}
