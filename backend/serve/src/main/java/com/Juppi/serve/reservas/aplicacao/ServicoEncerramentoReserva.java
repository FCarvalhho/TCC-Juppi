package com.Juppi.serve.reservas.aplicacao;

import static com.Juppi.serve.comum.dominio.CodigoErro.CONFLITO;
import static com.Juppi.serve.comum.dominio.FalhaNegocio.exigir;

import com.Juppi.serve.catalogo.aplicacao.AutorizacaoCatalogo;
import com.Juppi.serve.comum.dominio.*;
import com.Juppi.serve.reservas.dominio.*;

import java.time.Clock;
import java.util.UUID;

public final class ServicoEncerramentoReserva implements EncerrarReserva {
    private final RepositorioReservas reservas;
    private final RegistrarEncerramentoReserva registros;
    private final AutorizacaoCatalogo autorizacao;
    private final UnidadeDeTrabalho transacoes;
    private final Clock relogio;

    public ServicoEncerramentoReserva(
            RepositorioReservas reservas,
            RegistrarEncerramentoReserva registros,
            AutorizacaoCatalogo autorizacao,
            UnidadeDeTrabalho transacoes,
            Clock relogio) {
        this.reservas = reservas;
        this.registros = registros;
        this.autorizacao = autorizacao;
        this.transacoes = transacoes;
        this.relogio = relogio;
    }

    public Reserva concluir(UUID responsavel, UUID reserva) {
        return encerrar(responsavel, reserva, StatusReserva.CONCLUIDA);
    }

    public Reserva registrarAusencia(UUID responsavel, UUID reserva) {
        return encerrar(responsavel, reserva, StatusReserva.AUSENCIA);
    }

    private Reserva encerrar(UUID responsavel, UUID id, StatusReserva resultado) {
        return transacoes.executar(() -> {
            var conhecida =
                    reservas.buscar(id).orElseThrow(() -> FalhaNegocio.naoEncontrado("Reserva"));
            autorizacao.arenaDoUsuario(responsavel, conhecida.arenaId());
            autorizacao.bloquearQuadraDoUsuario(responsavel, conhecida.quadraId());
            var r = reservas.bloquear(id).orElseThrow();
            if (r.status() == resultado) return r;
            exigir(
                    r.status() == StatusReserva.CONFIRMADA && !relogio.instant().isBefore(r.fim()),
                    CONFLITO,
                    "Registre conclusão ou ausência somente após o término de reserva confirmada.");
            registros.registrar(id, responsavel, resultado);
            return reservas.buscar(id).orElseThrow();
        });
    }
}
