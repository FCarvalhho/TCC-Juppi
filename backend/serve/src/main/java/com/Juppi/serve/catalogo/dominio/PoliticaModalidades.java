package com.Juppi.serve.catalogo.dominio;

import static com.Juppi.serve.comum.dominio.CodigoErro.ENTRADA_INVALIDA;
import static com.Juppi.serve.comum.dominio.FalhaNegocio.exigir;

import java.text.Normalizer;

public final class PoliticaModalidades {
    public DadosModalidade normalizar(DadosModalidade dados) {
        exigir(
                dados != null && dados.nome() != null,
                ENTRADA_INVALIDA,
                "Informe o nome da modalidade.");
        String nome = limpar(dados.nome());
        exigir(
                nome.length() >= 2 && nome.length() <= 50,
                ENTRADA_INVALIDA,
                "O nome da modalidade deve ter entre 2 e 50 caracteres.");
        String descricao = dados.descricao() == null ? null : dados.descricao().strip();
        exigir(
                descricao == null || descricao.length() <= 150,
                ENTRADA_INVALIDA,
                "A descrição deve ter até 150 caracteres.");
        return new DadosModalidade(
                nome, descricao == null || descricao.isBlank() ? null : descricao);
    }

    public String filtro(String nome) {
        exigir(
                nome != null && nome.length() <= 100,
                ENTRADA_INVALIDA,
                "Filtro de modalidade inválido.");
        return limpar(nome);
    }

    private String limpar(String texto) {
        return Normalizer.normalize(texto.strip().replaceAll("\\s+", " "), Normalizer.Form.NFC);
    }
}
