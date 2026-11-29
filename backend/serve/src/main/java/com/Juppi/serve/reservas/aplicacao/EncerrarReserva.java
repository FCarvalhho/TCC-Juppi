package com.Juppi.serve.reservas.aplicacao;

import com.Juppi.serve.reservas.dominio.Reserva;

import java.util.UUID;

public interface EncerrarReserva {
    Reserva concluir(UUID responsavel, UUID reserva);

    Reserva registrarAusencia(UUID responsavel, UUID reserva);
}
