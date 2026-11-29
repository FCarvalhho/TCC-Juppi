package com.Juppi.serve.identidade.dominio;

import static com.Juppi.serve.comum.dominio.CodigoErro.ENTRADA_INVALIDA;
import static com.Juppi.serve.comum.dominio.FalhaNegocio.exigir;

public final class PoliticaPerfis {
    public AtualizacaoAtleta normalizar(AtualizacaoAtleta dados) {
        exigir(
                dados != null && dados.versao() >= 0,
                ENTRADA_INVALIDA,
                "Informe os dados e a versão do perfil.");
        return new AtualizacaoAtleta(nome(dados.nomeCompleto(), "nome completo"), dados.versao());
    }

    public AtualizacaoProprietario normalizar(AtualizacaoProprietario dados) {
        exigir(
                dados != null && dados.versao() >= 0,
                ENTRADA_INVALIDA,
                "Informe os dados e a versão do perfil.");
        String fantasia = opcional(dados.nomeFantasia(), 150, "nome fantasia");
        String telefone = opcional(dados.telefone(), 20, "telefone");
        return new AtualizacaoProprietario(
                nome(dados.razaoSocial(), "nome/razão social"), fantasia, telefone, dados.versao());
    }

    private String nome(String valor, String campo) {
        String normalizado = opcional(valor, 150, campo);
        exigir(normalizado != null, ENTRADA_INVALIDA, "Informe " + campo + ".");
        return normalizado;
    }

    private String opcional(String valor, int tamanho, String campo) {
        if (valor == null || valor.isBlank()) return null;
        String texto = valor.strip();
        exigir(
                texto.length() <= tamanho && texto.codePoints().noneMatch(Character::isISOControl),
                ENTRADA_INVALIDA,
                "Campo " + campo + " inválido.");
        return texto;
    }
}
