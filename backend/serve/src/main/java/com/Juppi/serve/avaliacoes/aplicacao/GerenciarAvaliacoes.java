package com.Juppi.serve.avaliacoes.aplicacao;

import com.Juppi.serve.avaliacoes.dominio.*;

import java.util.*;

public interface GerenciarAvaliacoes {
    Avaliacao registrar(UUID atleta, UUID reserva, int nota, String comentario);

    List<Avaliacao> daArena(UUID arena, int pagina);

    List<Avaliacao> daQuadra(UUID quadra, int pagina);

    Reputacao reputacaoArena(UUID arena);

    Reputacao reputacaoQuadra(UUID quadra);
}
