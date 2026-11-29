package com.Juppi.serve.reservas.aplicacao;

import com.Juppi.serve.reservas.dominio.RegistroPresencial;
import com.Juppi.serve.reservas.dominio.ReservaPresencial;

import java.math.BigDecimal;
import java.util.UUID;

public interface GerenciarPresenciais {
    ReservaPresencial registrar(UUID ator, UUID arena, RegistroPresencial dados);

    ReservaPresencial consultar(UUID ator, UUID reserva);

    ReservaPresencial receber(UUID ator, UUID reserva, BigDecimal valor);

    ReservaPresencial cancelar(UUID ator, UUID reserva, String motivo);
}
