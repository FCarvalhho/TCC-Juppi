package com.Juppi.serve.catalogo.aplicacao;

import com.Juppi.serve.catalogo.dominio.EnderecoGeocodificado;

import java.util.List;

public interface GeocodificarEndereco {
    List<EnderecoGeocodificado> buscar(String endereco);
}
