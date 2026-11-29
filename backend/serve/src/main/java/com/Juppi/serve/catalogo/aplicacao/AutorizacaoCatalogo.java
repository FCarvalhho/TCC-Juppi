package com.Juppi.serve.catalogo.aplicacao;

import static com.Juppi.serve.comum.dominio.CodigoErro.NAO_ENCONTRADO;
import static com.Juppi.serve.comum.dominio.FalhaNegocio.exigir;

import com.Juppi.serve.catalogo.dominio.Arena;
import com.Juppi.serve.catalogo.dominio.ContextoQuadra;
import com.Juppi.serve.catalogo.dominio.RepositorioArenas;
import com.Juppi.serve.catalogo.dominio.RepositorioQuadras;
import com.Juppi.serve.comum.dominio.FalhaNegocio;

import java.util.UUID;

/** Autoriza o vínculo do ator com um recurso; não executa SQL nem produz HTTP. */
public final class AutorizacaoCatalogo {
    private final RepositorioArenas arenas;
    private final RepositorioQuadras quadras;

    public AutorizacaoCatalogo(RepositorioArenas arenas, RepositorioQuadras quadras) {
        this.arenas = arenas;
        this.quadras = quadras;
    }

    public Arena arenaDoUsuario(UUID usuario, UUID arena) {
        Arena encontrada =
                arenas.buscar(arena).orElseThrow(() -> FalhaNegocio.naoEncontrado("Arena"));
        exigir(
                encontrada.proprietarioId().equals(usuario),
                NAO_ENCONTRADO,
                "Arena não encontrada.");
        return encontrada;
    }

    public ContextoQuadra quadraDoUsuario(UUID usuario, UUID quadra) {
        ContextoQuadra encontrada =
                quadras.buscarContexto(quadra)
                        .orElseThrow(() -> FalhaNegocio.naoEncontrado("Quadra"));
        exigir(
                encontrada.proprietarioId().equals(usuario),
                NAO_ENCONTRADO,
                "Quadra não encontrada.");
        return encontrada;
    }

    public ContextoQuadra bloquearQuadraDoUsuario(UUID usuario, UUID quadra) {
        ContextoQuadra encontrada =
                quadras.bloquear(quadra).orElseThrow(() -> FalhaNegocio.naoEncontrado("Quadra"));
        exigir(
                encontrada.proprietarioId().equals(usuario),
                NAO_ENCONTRADO,
                "Quadra não encontrada.");
        return encontrada;
    }

    public Arena bloquearArenaDoUsuario(UUID usuario, UUID arena) {
        arenaDoUsuario(usuario, arena);
        var encontrada =
                arenas.bloquear(arena).orElseThrow(() -> FalhaNegocio.naoEncontrado("Arena"));
        exigir(
                encontrada.proprietarioId().equals(usuario),
                NAO_ENCONTRADO,
                "Arena não encontrada.");
        return encontrada;
    }
}
