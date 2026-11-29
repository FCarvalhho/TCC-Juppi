package com.Juppi.serve.reservas.dominio;

import java.time.OffsetDateTime;
import java.util.*;

public interface RepositorioTratamentoReservas {
    Optional<CancelamentoArena> buscar(UUID reserva);

    void cancelar(UUID responsavel, UUID reserva, DadosCancelamentoArena dados);

    void escolherReembolso(UUID reserva, UUID ator, boolean automatico);

    UUID remarcar(UUID origem, UUID quadra, OffsetDateTime inicio, UUID ator);

    List<UUID> escolhasVencidas();
}
