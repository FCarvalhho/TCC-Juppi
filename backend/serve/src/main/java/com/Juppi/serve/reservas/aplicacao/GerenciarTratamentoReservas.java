package com.Juppi.serve.reservas.aplicacao;

import com.Juppi.serve.financeiro.dominio.CheckoutReserva;
import com.Juppi.serve.reservas.dominio.*;

import java.time.OffsetDateTime;
import java.util.*;

public interface GerenciarTratamentoReservas {
    CancelamentoArena cancelarArena(UUID responsavel, UUID reserva, DadosCancelamentoArena dados);

    CancelamentoArena consultar(UUID usuario, UUID reserva);

    CancelamentoArena escolherReembolso(UUID atleta, UUID reserva);

    CheckoutReserva remarcar(UUID atleta, UUID reserva, UUID quadra, OffsetDateTime inicio);

    List<BeneficioReserva> beneficios(UUID atleta, int pagina);

    void processarPrazos();
}
