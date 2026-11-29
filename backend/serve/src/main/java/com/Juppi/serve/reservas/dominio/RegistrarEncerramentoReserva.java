package com.Juppi.serve.reservas.dominio;

import java.util.UUID;

public interface RegistrarEncerramentoReserva {
    void registrar(UUID reserva, UUID responsavel, StatusReserva resultado);
}
