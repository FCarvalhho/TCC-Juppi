package com.Juppi.serve.catalogo;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.Juppi.serve.catalogo.dominio.HorarioSemanal;
import com.Juppi.serve.catalogo.dominio.IntervaloOcupado;
import com.Juppi.serve.catalogo.dominio.PoliticaAgenda;
import com.Juppi.serve.comum.dominio.CodigoErro;
import com.Juppi.serve.comum.dominio.FalhaNegocio;

import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.List;

class PoliticaAgendaTest {
    private final Clock relogio =
            Clock.fixed(Instant.parse("2026-11-02T12:00:00Z"), ZoneOffset.UTC);
    private final ZoneId fuso = ZoneId.of("America/Sao_Paulo");
    private final PoliticaAgenda politica = new PoliticaAgenda(relogio);

    private HorarioSemanal horario(int dia, String inicio, String fim) {
        return new HorarioSemanal(dia, LocalTime.parse(inicio), LocalTime.parse(fim));
    }

    @Test
    void permiteIntervalosAdjacentes() {
        assertDoesNotThrow(() ->
                politica.validarFuncionamento(
                        List.of(horario(1, "08:00", "12:00"), horario(1, "12:00", "18:00"))));
    }

    @Test
    void recusaSobreposicaoSemanal() {
        var erro =
                assertThrows(
                        FalhaNegocio.class,
                        () ->
                                politica.validarFuncionamento(
                                        List.of(
                                                horario(1, "08:00", "13:00"),
                                                horario(1, "12:00", "18:00"))));
        assertEquals(CodigoErro.CONFLITO, erro.codigo());
    }

    @Test
    void permiteMesmasHorasEmDiasDiferentes() {
        assertDoesNotThrow(() ->
                politica.validarFuncionamento(
                        List.of(horario(1, "08:00", "13:00"), horario(2, "08:00", "13:00"))));
    }

    @Test
    void rejeitaDiaForaDaSemana() {
        assertThrows(
                FalhaNegocio.class,
                () -> politica.validarFuncionamento(List.of(horario(7, "08:00", "13:00"))));
    }

    @Test
    void rejeitaIntervaloInvertido() {
        assertThrows(
                FalhaNegocio.class,
                () -> politica.validarFuncionamento(List.of(horario(1, "18:00", "08:00"))));
    }

    @Test
    void rejeitaSegundosNaConfiguracao() {
        assertThrows(
                FalhaNegocio.class,
                () -> politica.validarFuncionamento(List.of(horario(1, "08:00:01", "18:00"))));
    }

    @Test
    void respeitaLimiteDeNoventaDias() {
        assertDoesNotThrow(
                () -> politica.validarConsulta(LocalDate.of(2026, 11, 2).plusDays(90), fuso));
        assertThrows(
                FalhaNegocio.class,
                () -> politica.validarConsulta(LocalDate.of(2026, 11, 2).plusDays(91), fuso));
    }

    @Test
    void usaDataLocalDaArenaNaViradaDoDia() {
        var virada =
                new PoliticaAgenda(
                        Clock.fixed(Instant.parse("2026-11-03T01:00:00Z"), ZoneOffset.UTC));
        assertDoesNotThrow(() -> virada.validarConsulta(LocalDate.of(2026, 11, 2), fuso));
    }

    @Test
    void naoOfereceHorarioPassadoOuQueJaComecou() {
        var livres =
                politica.gerarDisponibilidade(
                        LocalDate.of(2026, 11, 2),
                        fuso,
                        List.of(horario(1, "08:00", "11:00")),
                        List.of(),
                        BigDecimal.TEN);
        assertEquals(1, livres.size());
        assertEquals(LocalTime.of(10, 0), livres.getFirst().inicio().toLocalTime());
    }

    @Test
    void reservaAdjacenteNaoBloqueiaSlotLivre() {
        var ocupacao =
                new IntervaloOcupado(
                        Instant.parse("2026-11-03T14:00:00Z"),
                        Instant.parse("2026-11-03T15:00:00Z"));
        var livres =
                politica.gerarDisponibilidade(
                        LocalDate.of(2026, 11, 3),
                        fuso,
                        List.of(horario(2, "10:00", "12:00")),
                        List.of(ocupacao),
                        BigDecimal.TEN);
        assertEquals(1, livres.size());
        assertEquals(LocalTime.of(10, 0), livres.getFirst().inicio().toLocalTime());
    }

    @Test
    void umaOcupacaoParcialBloqueiaOsSlotsSobrepostos() {
        var ocupacao =
                new IntervaloOcupado(
                        Instant.parse("2026-11-03T13:30:00Z"),
                        Instant.parse("2026-11-03T14:30:00Z"));
        var livres =
                politica.gerarDisponibilidade(
                        LocalDate.of(2026, 11, 3),
                        fuso,
                        List.of(horario(2, "10:00", "12:00")),
                        List.of(ocupacao),
                        BigDecimal.TEN);
        assertTrue(livres.isEmpty());
    }

    @Test
    void naoGeraReservasAlemDoFechamento() {
        var livres =
                politica.gerarDisponibilidade(
                        LocalDate.of(2026, 11, 3),
                        fuso,
                        List.of(horario(2, "10:00", "11:30")),
                        List.of(),
                        BigDecimal.TEN);
        assertEquals(1, livres.size());
        assertEquals(
                Duration.ofHours(1),
                Duration.between(livres.getFirst().inicio(), livres.getFirst().fim()));
    }

    @Test
    void rejeitaSolicitacaoForaDoFuncionamento() {
        assertThrows(
                FalhaNegocio.class,
                () ->
                        politica.validarSolicitacao(
                                OffsetDateTime.parse("2026-11-03T17:30:00-03:00"),
                                fuso,
                                List.of(horario(2, "08:00", "18:00"))));
    }

    @Test
    void rejeitaSolicitacaoComSegundos() {
        assertThrows(
                FalhaNegocio.class,
                () ->
                        politica.validarSolicitacao(
                                OffsetDateTime.parse("2026-11-03T10:00:01-03:00"),
                                fuso,
                                List.of(horario(2, "08:00", "18:00"))));
    }

    @Test
    void aceitaFuncionamentoVazioParaFecharQuadraSemReservas() {
        assertDoesNotThrow(() -> politica.validarFuncionamento(List.of()));
    }

    @Test
    void confirmacaoDeSolicitacaoQueJaComecouRetornaConflito() {
        var erro =
                assertThrows(
                        FalhaNegocio.class,
                        () ->
                                politica.validarConfirmacao(
                                        OffsetDateTime.parse("2026-11-02T08:00:00-03:00"),
                                        fuso,
                                        List.of(horario(1, "08:00", "18:00"))));
        assertEquals(CodigoErro.CONFLITO, erro.codigo());
    }
}
