package com.Juppi.serve.catalogo.dominio;

import java.util.List;

public interface RepositorioBuscaQuadras {
    List<QuadraDisponivel> buscar(FiltroBuscaQuadras filtro);
}
