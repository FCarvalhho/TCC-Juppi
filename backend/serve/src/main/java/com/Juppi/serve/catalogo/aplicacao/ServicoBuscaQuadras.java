package com.Juppi.serve.catalogo.aplicacao;

import static com.Juppi.serve.comum.dominio.CodigoErro.ENTRADA_INVALIDA;
import static com.Juppi.serve.comum.dominio.FalhaNegocio.exigir;

import com.Juppi.serve.catalogo.dominio.FiltroBuscaQuadras;
import com.Juppi.serve.catalogo.dominio.QuadraDisponivel;
import com.Juppi.serve.catalogo.dominio.RepositorioBuscaQuadras;

import java.math.BigDecimal;
import java.util.List;

public final class ServicoBuscaQuadras implements BuscarQuadras {
    private final RepositorioBuscaQuadras buscas;

    public ServicoBuscaQuadras(RepositorioBuscaQuadras buscas) {
        this.buscas = buscas;
    }

    @Override
    public List<QuadraDisponivel> buscar(FiltroBuscaQuadras f) {
        exigir(
                f != null
                        && f.latitude() != null
                        && f.latitude().abs().compareTo(BigDecimal.valueOf(90)) <= 0
                        && f.longitude() != null
                        && f.longitude().abs().compareTo(BigDecimal.valueOf(180)) <= 0
                        && f.raioKm() != null
                        && f.raioKm().signum() > 0
                        && f.raioKm().compareTo(BigDecimal.valueOf(100)) <= 0
                        && f.inicio() != null
                        && f.fim() != null
                        && f.inicio().isBefore(f.fim())
                        && (f.modalidade() == null || f.modalidade().length() <= 50)
                        && (f.precoMin() == null || f.precoMin().signum() >= 0)
                        && (f.precoMax() == null || f.precoMax().signum() >= 0)
                        && (f.precoMin() == null
                                || f.precoMax() == null
                                || f.precoMin().compareTo(f.precoMax()) <= 0),
                ENTRADA_INVALIDA,
                "Latitude, longitude, raio, período ou valores inválidos.");
        return buscas.buscar(f);
    }
}
