package com.Juppi.serve.reservas.dominio;

import com.Juppi.serve.comum.dominio.Paginacao;

import java.util.*;

public interface RepositorioBeneficios {
    Optional<BeneficioReserva> buscar(UUID id);

    List<BeneficioReserva> listar(UUID atleta, Paginacao pagina);
}
