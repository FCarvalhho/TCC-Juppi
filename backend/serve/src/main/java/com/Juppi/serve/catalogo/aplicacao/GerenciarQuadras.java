package com.Juppi.serve.catalogo.aplicacao;

import com.Juppi.serve.catalogo.dominio.DadosQuadra;
import com.Juppi.serve.catalogo.dominio.QuadraGerenciada;

import java.util.List;
import java.util.UUID;

public interface GerenciarQuadras {
    List<QuadraGerenciada> listar(UUID usuario, UUID arena);

    QuadraGerenciada consultar(UUID usuario, UUID quadra);

    QuadraGerenciada criar(UUID usuario, UUID arena, DadosQuadra dados);

    QuadraGerenciada atualizar(UUID usuario, UUID quadra, DadosQuadra dados);
}
