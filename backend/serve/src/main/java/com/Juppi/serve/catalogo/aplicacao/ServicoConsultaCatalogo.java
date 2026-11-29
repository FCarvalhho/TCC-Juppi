package com.Juppi.serve.catalogo.aplicacao;

import static com.Juppi.serve.comum.dominio.CodigoErro.ENTRADA_INVALIDA;
import static com.Juppi.serve.comum.dominio.CodigoErro.NAO_ENCONTRADO;
import static com.Juppi.serve.comum.dominio.FalhaNegocio.exigir;

import com.Juppi.serve.catalogo.dominio.Arena;
import com.Juppi.serve.catalogo.dominio.Esporte;
import com.Juppi.serve.catalogo.dominio.Quadra;
import com.Juppi.serve.catalogo.dominio.RepositorioArenas;
import com.Juppi.serve.catalogo.dominio.RepositorioQuadras;
import com.Juppi.serve.comum.dominio.FalhaNegocio;
import com.Juppi.serve.comum.dominio.Paginacao;

import java.util.List;
import java.util.UUID;

public final class ServicoConsultaCatalogo implements ConsultarCatalogo {
    private final RepositorioArenas arenas;
    private final RepositorioQuadras quadras;

    public ServicoConsultaCatalogo(RepositorioArenas arenas, RepositorioQuadras quadras) {
        this.arenas = arenas;
        this.quadras = quadras;
    }

    @Override
    public List<Esporte> esportes() {
        return quadras.esportes();
    }

    @Override
    public List<Arena> arenas(String nome, String cidade, int pagina) {
        exigir(
                nome != null && cidade != null && nome.length() <= 100 && cidade.length() <= 100,
                ENTRADA_INVALIDA,
                "Filtros inválidos.");
        return arenas.listarPublicadas(nome.trim(), cidade.trim(), new Paginacao(pagina));
    }

    @Override
    public Arena arena(UUID id) {
        Arena arena = arenas.buscar(id).orElseThrow(() -> FalhaNegocio.naoEncontrado("Arena"));
        exigir(arena.publicada(), NAO_ENCONTRADO, "Arena não encontrada.");
        return arena;
    }

    @Override
    public List<Quadra> quadras(UUID id) {
        arena(id);
        return quadras.listar(id);
    }
}
