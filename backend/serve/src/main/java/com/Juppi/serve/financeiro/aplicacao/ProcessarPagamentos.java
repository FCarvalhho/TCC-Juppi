package com.Juppi.serve.financeiro.aplicacao;

import com.Juppi.serve.financeiro.dominio.EventoProvedor;

public interface ProcessarPagamentos {
    void receber(EventoProvedor evento);

    void executarPendencias();
}
