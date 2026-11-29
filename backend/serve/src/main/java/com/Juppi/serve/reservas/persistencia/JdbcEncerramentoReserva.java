package com.Juppi.serve.reservas.persistencia;

import com.Juppi.serve.reservas.dominio.*;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.util.UUID;

@Repository
public class JdbcEncerramentoReserva implements RegistrarEncerramentoReserva {
    private final JdbcTemplate banco;

    public JdbcEncerramentoReserva(JdbcTemplate banco) {
        this.banco = banco;
    }

    public void registrar(UUID reserva, UUID responsavel, StatusReserva resultado) {
        banco.update(
                "UPDATE reservas.reservas SET status=?::reservas.status_reserva WHERE id=?",
                resultado.name(),
                reserva);
        banco.update(
                "INSERT INTO reservas.eventos_reserva(reserva_id,ator_id,tipo) VALUES(?,?,?)",
                reserva,
                responsavel,
                resultado == StatusReserva.CONCLUIDA ? "CONCLUSAO" : "AUSENCIA");
    }
}
