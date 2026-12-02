package com.Juppi.serve.identidade.dominio;

import static com.Juppi.serve.comum.dominio.CodigoErro.ENTRADA_INVALIDA;
import static com.Juppi.serve.comum.dominio.FalhaNegocio.exigir;

import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Locale;

public final class PoliticaCadastro {
    public static final int IDADE_MINIMA_ATLETA = 18;
    private static final ZoneId FUSO_CADASTRO = ZoneId.of("America/Sao_Paulo");
    private final Clock relogio;

    public PoliticaCadastro(Clock relogio) {
        this.relogio = relogio.withZone(FUSO_CADASTRO);
    }

    public String normalizarEmail(String email) {
        exigir(
                email != null && !email.isBlank() && email.length() <= 255 && email.contains("@"),
                ENTRADA_INVALIDA,
                "E-mail inválido.");
        return email.trim().toLowerCase(Locale.ROOT);
    }

    public void validarSenha(String senha) {
        exigir(
                senha != null && senha.length() >= 12 && senha.length() <= 128,
                ENTRADA_INVALIDA,
                "A senha deve ter de 12 a 128 caracteres.");
    }

    public void validarAtleta(DadosAtleta d) {
        exigir(
                d != null
                        && d.nomeCompleto() != null
                        && !d.nomeCompleto().isBlank()
                        && d.nomeCompleto().length() <= 150
                        && d.cpf() != null
                        && d.cpf().matches("[0-9]{11}")
                        && d.dataNascimento() != null
                        && d.dataNascimento().isBefore(LocalDate.now(relogio)),
                ENTRADA_INVALIDA,
                "Dados do atleta inválidos.");
        exigir(
                !d.dataNascimento().isAfter(LocalDate.now(relogio).minusYears(IDADE_MINIMA_ATLETA)),
                ENTRADA_INVALIDA,
                "Cadastro permitido apenas para atletas com "
                        + IDADE_MINIMA_ATLETA
                        + " anos ou mais.");
    }

    public void validarProprietario(DadosProprietario d) {
        exigir(
                d != null
                        && d.razaoSocial() != null
                        && !d.razaoSocial().isBlank()
                        && d.razaoSocial().length() <= 150
                        && d.tipoDocumento() != null
                        && d.numeroDocumento() != null
                        && d.numeroDocumento()
                                .matches(
                                        d.tipoDocumento() == TipoDocumento.CPF
                                                ? "[0-9]{11}"
                                                : "[0-9]{14}"),
                ENTRADA_INVALIDA,
                "Informe os dados do titular e CPF com 11 ou CNPJ com 14 dígitos, sem pontuação.");
    }
}
