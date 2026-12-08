package com.Juppi.serve.catalogo.api.dto;

import com.Juppi.serve.catalogo.dominio.AbrangenciaModalidade;
import com.Juppi.serve.catalogo.dominio.Modalidade;

public record ModalidadeResponse(
        int id, String nome, String descricao, AbrangenciaModalidade abrangencia) {
    public static ModalidadeResponse de(Modalidade modalidade) {
        return new ModalidadeResponse(
                modalidade.id(),
                modalidade.nome(),
                modalidade.descricao(),
                modalidade.abrangencia());
    }
}
