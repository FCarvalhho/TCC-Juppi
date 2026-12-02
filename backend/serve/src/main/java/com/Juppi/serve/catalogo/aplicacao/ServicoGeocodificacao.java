package com.Juppi.serve.catalogo.aplicacao;

import static com.Juppi.serve.comum.dominio.CodigoErro.ENTRADA_INVALIDA;
import static com.Juppi.serve.comum.dominio.FalhaNegocio.exigir;

import com.Juppi.serve.catalogo.dominio.ConsultarCoordenadas;
import com.Juppi.serve.catalogo.dominio.EnderecoGeocodificado;

import java.util.List;

public final class ServicoGeocodificacao implements GeocodificarEndereco {
    private final ConsultarCoordenadas coordenadas;

    public ServicoGeocodificacao(ConsultarCoordenadas coordenadas) {
        this.coordenadas = coordenadas;
    }

    @Override
    public List<EnderecoGeocodificado> buscar(String endereco) {
        exigir(
                endereco != null
                        && !endereco.isBlank()
                        && endereco.length() <= 500
                        && endereco.codePoints().noneMatch(Character::isISOControl),
                ENTRADA_INVALIDA,
                "Informe um endereço válido.");
        return coordenadas.buscar(endereco.strip());
    }
}
