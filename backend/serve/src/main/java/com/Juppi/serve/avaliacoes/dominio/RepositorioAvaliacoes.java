package com.Juppi.serve.avaliacoes.dominio;

import com.Juppi.serve.comum.dominio.Paginacao;

import java.util.*;

public interface RepositorioAvaliacoes {
    Avaliacao registrar(UUID atleta, UUID reserva, UUID arena, int nota, String comentario);

    List<Avaliacao> listar(UUID arena, UUID quadra, Paginacao pagina);

    Reputacao reputacao(UUID arena, UUID quadra);
}
