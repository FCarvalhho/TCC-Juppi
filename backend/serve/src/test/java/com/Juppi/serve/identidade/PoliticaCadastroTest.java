package com.Juppi.serve.identidade;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import com.Juppi.serve.comum.dominio.FalhaNegocio;
import com.Juppi.serve.identidade.dominio.DadosAtleta;
import com.Juppi.serve.identidade.dominio.DadosProprietario;
import com.Juppi.serve.identidade.dominio.PoliticaCadastro;
import com.Juppi.serve.identidade.dominio.TipoDocumento;

import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;

class PoliticaCadastroTest {
    private final PoliticaCadastro politica =
            new PoliticaCadastro(
                    Clock.fixed(Instant.parse("2026-11-02T12:00:00Z"), ZoneOffset.UTC));

    @Test
    void normalizaEmail() {
        assertEquals("atleta@exemplo.com", politica.normalizarEmail(" Atleta@Exemplo.COM "));
    }

    @Test
    void rejeitaEmailVazio() {
        assertThrows(FalhaNegocio.class, () -> politica.normalizarEmail(" "));
    }

    @Test
    void rejeitaSenhaCurta() {
        assertThrows(FalhaNegocio.class, () -> politica.validarSenha("12345678901"));
    }

    @Test
    void rejeitaSenhaLonga() {
        assertThrows(FalhaNegocio.class, () -> politica.validarSenha("x".repeat(129)));
    }

    @Test
    void permiteLimitesDaSenha() {
        assertDoesNotThrow(() -> politica.validarSenha("x".repeat(12)));
        assertDoesNotThrow(() -> politica.validarSenha("x".repeat(128)));
    }

    @Test
    void rejeitaNascimentoFuturo() {
        assertThrows(
                FalhaNegocio.class,
                () ->
                        politica.validarAtleta(
                                new DadosAtleta(
                                        "Atleta", "12345678901", LocalDate.of(2027, 1, 1))));
    }

    @Test
    void rejeitaCpfComPontuacao() {
        assertThrows(
                FalhaNegocio.class,
                () ->
                        politica.validarAtleta(
                                new DadosAtleta(
                                        "Atleta", "123.456.789-01", LocalDate.of(2000, 1, 1))));
    }

    @Test
    void aceitaAtletaQueCompletaDezoitoAnosHoje() {
        assertDoesNotThrow(() -> politica.validarAtleta(atletaNascidoEm(2008, 11, 2)));
    }

    @Test
    void rejeitaAtletaQueCompletaDezoitoAnosAmanha() {
        var erro =
                assertThrows(
                        FalhaNegocio.class,
                        () -> politica.validarAtleta(atletaNascidoEm(2008, 11, 3)));
        assertEquals(
                "Cadastro permitido apenas para atletas com 18 anos ou mais.", erro.getMessage());
    }

    @Test
    void rejeitaAtletaDezesseteAnosMesmoQueFezAniversario() {
        assertThrows(FalhaNegocio.class, () -> politica.validarAtleta(atletaNascidoEm(2009, 1, 1)));
    }

    @Test
    void aniversarioSegueDataDeSaoPauloMesmoSeServidorJaVirouODia() {
        var antesDaMeiaNoite =
                new PoliticaCadastro(
                        Clock.fixed(Instant.parse("2026-11-03T02:59:59Z"), ZoneOffset.UTC));
        assertThrows(
                FalhaNegocio.class,
                () -> antesDaMeiaNoite.validarAtleta(atletaNascidoEm(2008, 11, 3)));
        var depoisDaMeiaNoite =
                new PoliticaCadastro(
                        Clock.fixed(Instant.parse("2026-11-03T03:00:00Z"), ZoneOffset.UTC));
        assertDoesNotThrow(() -> depoisDaMeiaNoite.validarAtleta(atletaNascidoEm(2008, 11, 3)));
    }

    @Test
    void nascimentoEmVinteENoveDeFevereiroSegueAnosCompletos() {
        var fevereiro =
                new PoliticaCadastro(
                        Clock.fixed(Instant.parse("2026-02-28T12:00:00Z"), ZoneOffset.UTC));
        assertThrows(
                FalhaNegocio.class, () -> fevereiro.validarAtleta(atletaNascidoEm(2008, 2, 29)));
        var marco =
                new PoliticaCadastro(
                        Clock.fixed(Instant.parse("2026-03-01T12:00:00Z"), ZoneOffset.UTC));
        assertDoesNotThrow(() -> marco.validarAtleta(atletaNascidoEm(2008, 2, 29)));
    }

    private DadosAtleta atletaNascidoEm(int ano, int mes, int dia) {
        return new DadosAtleta("Atleta", "12345678901", LocalDate.of(ano, mes, dia));
    }

    @Test
    void rejeitaTipoCpfComTamanhoCnpj() {
        assertThrows(
                FalhaNegocio.class,
                () ->
                        politica.validarProprietario(
                                new DadosProprietario(
                                        "Arena", TipoDocumento.CPF, "12345678901234", null)));
    }

    @Test
    void aceitaCnpjComFormatoEsperado() {
        assertDoesNotThrow(() ->
                politica.validarProprietario(
                        new DadosProprietario(
                                "Arena", TipoDocumento.CNPJ, "12345678901234", null)));
    }
}
