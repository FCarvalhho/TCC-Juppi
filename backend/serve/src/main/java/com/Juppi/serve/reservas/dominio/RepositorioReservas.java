package com.Juppi.serve.reservas.dominio;

import com.Juppi.serve.comum.dominio.Paginacao;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface RepositorioReservas {

    Optional<Reserva> buscar(UUID id);

    Optional<Reserva> bloquear(UUID id);

    List<Reserva> listarDoAtleta(UUID atleta, Paginacao pagina);

    List<Reserva> listarDaArena(UUID arena, Paginacao pagina);

    void decidir(UUID id, StatusReserva status, String motivo);

    int expirarLegado();
}
