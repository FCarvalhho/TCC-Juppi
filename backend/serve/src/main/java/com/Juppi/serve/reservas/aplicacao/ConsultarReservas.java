package com.Juppi.serve.reservas.aplicacao;

import com.Juppi.serve.reservas.dominio.Reserva;

import java.util.List;
import java.util.UUID;

public interface ConsultarReservas {

    Reserva consultar(UUID usuario, UUID reserva);

    List<Reserva> minhas(UUID atleta, int pagina);

    List<Reserva> daArena(UUID usuario, UUID arena, int pagina);
}
