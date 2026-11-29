package com.Juppi.serve.reservas.dominio;

import com.Juppi.serve.catalogo.dominio.OrcamentoEspaco;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.Optional;
import java.util.UUID;

public interface RepositorioPresenciais {
    UUID criar(
            UUID ator, RegistroPresencial dados, OffsetDateTime inicio, OrcamentoEspaco orcamento);

    Optional<ReservaPresencial> buscar(UUID reserva);

    void receber(UUID reserva, UUID ator, BigDecimal valor);

    void cancelar(UUID reserva, UUID ator, String motivo);
}
