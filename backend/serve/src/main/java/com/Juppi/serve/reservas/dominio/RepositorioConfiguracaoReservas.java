package com.Juppi.serve.reservas.dominio;

import java.util.UUID;

public interface RepositorioConfiguracaoReservas {
    ConfiguracaoReservas buscar(UUID arena);

    void salvar(ConfiguracaoReservas configuracao, UUID ator);
}
