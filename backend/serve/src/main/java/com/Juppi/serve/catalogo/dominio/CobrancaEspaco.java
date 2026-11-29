package com.Juppi.serve.catalogo.dominio;

import static com.Juppi.serve.comum.dominio.CodigoErro.ENTRADA_INVALIDA;
import static com.Juppi.serve.comum.dominio.FalhaNegocio.exigir;

import java.math.BigDecimal;

public record CobrancaEspaco(
        UnidadeCobranca unidade, BigDecimal precoUnitario, Integer duracaoSessaoMinutos) {
    public void validar() {
        exigir(
                unidade != null
                        && precoUnitario != null
                        && precoUnitario.signum() > 0
                        && precoUnitario.scale() <= 2
                        && precoUnitario.compareTo(new BigDecimal("99999999.99")) <= 0,
                ENTRADA_INVALIDA,
                "Informe unidade e preço positivo com até duas casas decimais.");
        exigir(
                unidade == UnidadeCobranca.POR_SESSAO
                        ? duracaoSessaoMinutos != null && duracaoSessaoMinutos > 0
                        : duracaoSessaoMinutos == null,
                ENTRADA_INVALIDA,
                "Por sessão, informe a duração em minutos; por hora, não informe duração de sessão.");
    }

    public OrcamentoEspaco orcar(Integer quantidadeHoras) {
        validar();
        if (unidade == UnidadeCobranca.POR_SESSAO) {
            exigir(
                    quantidadeHoras == null,
                    ENTRADA_INVALIDA,
                    "Por sessão é permitida uma sessão, sem quantidade de horas.");
            return new OrcamentoEspaco(unidade, precoUnitario, duracaoSessaoMinutos, precoUnitario);
        }
        int horas = quantidadeHoras == null ? 1 : quantidadeHoras;
        exigir(
                horas > 0 && horas <= Integer.MAX_VALUE / 60,
                ENTRADA_INVALIDA,
                "Informe uma quantidade positiva de horas inteiras.");
        var total = precoUnitario.multiply(BigDecimal.valueOf(horas));
        exigir(
                total.compareTo(new BigDecimal("99999999.99")) <= 0,
                ENTRADA_INVALIDA,
                "Valor total excede a precisão monetária suportada.");
        return new OrcamentoEspaco(unidade, precoUnitario, horas * 60, total);
    }
}
