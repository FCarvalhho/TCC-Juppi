package com.Juppi.serve.catalogo.dominio;

import java.util.List;

public interface ConsultarCoordenadas {
    List<EnderecoGeocodificado> buscar(String endereco);
}
