package com.Juppi.serve.reservas;

import static org.junit.jupiter.api.Assertions.assertEquals;

import com.Juppi.serve.catalogo.dominio.UnidadeCobranca;
import com.Juppi.serve.reservas.api.dto.ReservaResponse;
import com.Juppi.serve.reservas.dominio.CondicoesContratadas;
import com.Juppi.serve.reservas.dominio.ModalidadeReserva;
import com.Juppi.serve.reservas.dominio.Reserva;
import com.Juppi.serve.reservas.dominio.StatusReserva;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import tools.jackson.databind.json.JsonMapper;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.UUID;

class ReservaResponseTest {
    private final JsonMapper json = JsonMapper.builder().findAndAddModules().build();

    @ParameterizedTest
    @CsvSource({
        "America/Sao_Paulo, 2026-12-08T15:00:00Z, 2026-12-08T12:00:00",
        "America/Manaus, 2026-12-08T15:00:00Z, 2026-12-08T11:00:00",
        "America/Rio_Branco, 2026-12-08T15:00:00Z, 2026-12-08T10:00:00",
        "America/Sao_Paulo, 2026-12-09T01:00:00Z, 2026-12-08T22:00:00",
        "Asia/Tokyo, 2026-12-08T18:00:00Z, 2026-12-09T03:00:00"
    })
    void respostaInformaFusoSemDeslocarInstantesDuracaoOuPreco(
            String fusoHorario, Instant inicio, LocalDateTime inicioLocal) {
        var fim = inicio.plus(Duration.ofHours(3));
        var precoUnitario = new BigDecimal("70.00");
        var precoTotal = new BigDecimal("210.00");
        var reserva =
                new Reserva(
                        UUID.randomUUID(),
                        UUID.randomUUID(),
                        UUID.randomUUID(),
                        UUID.randomUUID(),
                        "Nossa Arena Beach",
                        "Quadra de areia",
                        1,
                        inicio,
                        fim,
                        fusoHorario,
                        StatusReserva.CONFIRMADA,
                        ModalidadeReserva.ONLINE,
                        precoTotal,
                        inicio.minus(Duration.ofDays(1)),
                        inicio.minus(Duration.ofHours(12)),
                        null,
                        new CondicoesContratadas(
                                UnidadeCobranca.POR_HORA, precoUnitario, 180, precoTotal),
                        null,
                        BigDecimal.ZERO,
                        null);

        var resposta = ReservaResponse.de(reserva);
        var corpo = json.readTree(json.writeValueAsString(resposta));

        assertEquals(fusoHorario, corpo.path("fusoHorario").asString());
        assertEquals(inicio, Instant.parse(corpo.path("inicio").asString()));
        assertEquals(fim, Instant.parse(corpo.path("fim").asString()));
        assertEquals(
                inicioLocal,
                resposta.inicio().atZone(ZoneId.of(resposta.fusoHorario())).toLocalDateTime());
        assertEquals(Duration.ofHours(3), Duration.between(resposta.inicio(), resposta.fim()));
        assertEquals(180, resposta.condicoes().duracaoMinutos());
        assertEquals(precoUnitario, resposta.condicoes().precoUnitario());
        assertEquals(precoTotal, resposta.precoTotal());
    }
}
