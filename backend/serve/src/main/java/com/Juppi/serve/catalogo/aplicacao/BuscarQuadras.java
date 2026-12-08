package com.Juppi.serve.catalogo.aplicacao;

import com.Juppi.serve.catalogo.dominio.FiltroBuscaQuadras;
import com.Juppi.serve.catalogo.dominio.QuadraDisponivel;

import java.util.List;

public interface BuscarQuadras {
    List<QuadraDisponivel> buscar(FiltroBuscaQuadras filtro);
}
