package com.Juppi.serve.avaliacoes.aplicacao;

import static com.Juppi.serve.comum.dominio.CodigoErro.*;
import static com.Juppi.serve.comum.dominio.FalhaNegocio.exigir;

import com.Juppi.serve.avaliacoes.dominio.*;
import com.Juppi.serve.catalogo.aplicacao.ConsultarCatalogo;
import com.Juppi.serve.catalogo.dominio.*;
import com.Juppi.serve.comum.dominio.*;
import com.Juppi.serve.reservas.dominio.*;

import java.util.*;

public final class ServicoAvaliacoes implements GerenciarAvaliacoes {
    private final RepositorioAvaliacoes avaliacoes;
    private final RepositorioReservas reservas;
    private final RepositorioQuadras quadras;
    private final ConsultarCatalogo catalogo;
    private final UnidadeDeTrabalho transacoes;

    public ServicoAvaliacoes(
            RepositorioAvaliacoes avaliacoes,
            RepositorioReservas reservas,
            RepositorioQuadras quadras,
            ConsultarCatalogo catalogo,
            UnidadeDeTrabalho transacoes) {
        this.avaliacoes = avaliacoes;
        this.reservas = reservas;
        this.quadras = quadras;
        this.catalogo = catalogo;
        this.transacoes = transacoes;
    }

    public Avaliacao registrar(UUID atleta, UUID id, int nota, String comentario) {
        exigir(
                nota >= 1 && nota <= 5 && (comentario == null || comentario.length() <= 2000),
                ENTRADA_INVALIDA,
                "Informe nota de 1 a 5 e comentário de até 2000 caracteres.");
        return transacoes.executar(() -> {
            var r =
                    reservas.bloquear(id)
                            .filter(x -> Objects.equals(x.atletaId(), atleta))
                            .orElseThrow(() -> FalhaNegocio.naoEncontrado("Reserva"));
            exigir(
                    r.status() == StatusReserva.CONCLUIDA,
                    CONFLITO,
                    "Avalie somente após a conclusão registrada pelo proprietário.");
            return avaliacoes.registrar(
                    atleta,
                    id,
                    r.arenaId(),
                    nota,
                    comentario == null || comentario.isBlank() ? null : comentario.strip());
        });
    }

    public List<Avaliacao> daArena(UUID arena, int pagina) {
        catalogo.arena(arena);
        return avaliacoes.listar(arena, null, new Paginacao(pagina));
    }

    public List<Avaliacao> daQuadra(UUID quadra, int pagina) {
        var q = publica(quadra);
        return avaliacoes.listar(q.arenaId(), quadra, new Paginacao(pagina));
    }

    public Reputacao reputacaoArena(UUID arena) {
        catalogo.arena(arena);
        return avaliacoes.reputacao(arena, null);
    }

    public Reputacao reputacaoQuadra(UUID quadra) {
        var q = publica(quadra);
        return avaliacoes.reputacao(q.arenaId(), quadra);
    }

    private ContextoQuadra publica(UUID id) {
        return quadras.buscarContexto(id)
                .filter(ContextoQuadra::disponivel)
                .orElseThrow(() -> FalhaNegocio.naoEncontrado("Quadra"));
    }
}
