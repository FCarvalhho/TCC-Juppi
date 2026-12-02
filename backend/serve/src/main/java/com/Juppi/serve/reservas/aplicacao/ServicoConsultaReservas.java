package com.Juppi.serve.reservas.aplicacao;

import com.Juppi.serve.catalogo.aplicacao.AutorizacaoCatalogo;
import com.Juppi.serve.comum.dominio.FalhaNegocio;
import com.Juppi.serve.comum.dominio.Paginacao;
import com.Juppi.serve.reservas.dominio.RepositorioReservas;
import com.Juppi.serve.reservas.dominio.Reserva;

import java.util.List;
import java.util.UUID;

public final class ServicoConsultaReservas implements ConsultarReservas {
    private final RepositorioReservas reservas;
    private final AutorizacaoCatalogo autorizacao;

    public ServicoConsultaReservas(RepositorioReservas reservas, AutorizacaoCatalogo autorizacao) {
        this.reservas = reservas;
        this.autorizacao = autorizacao;
    }

    @Override
    public Reserva consultar(UUID usuario, UUID id) {
        var reserva = obter(id);
        if (!java.util.Objects.equals(reserva.atletaId(), usuario))
            autorizacao.arenaDoUsuario(usuario, reserva.arenaId());
        return reserva;
    }

    @Override
    public List<Reserva> minhas(UUID usuario, int pagina) {
        return reservas.listarDoAtleta(usuario, new Paginacao(pagina));
    }

    @Override
    public List<Reserva> daArena(UUID usuario, UUID arena, int pagina) {
        autorizacao.arenaDoUsuario(usuario, arena);
        return reservas.listarDaArena(arena, new Paginacao(pagina));
    }

    private Reserva obter(UUID id) {
        return reservas.buscar(id).orElseThrow(() -> FalhaNegocio.naoEncontrado("Reserva"));
    }
}
