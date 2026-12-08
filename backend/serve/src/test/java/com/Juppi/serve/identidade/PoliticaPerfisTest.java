package com.Juppi.serve.identidade;

import static org.junit.jupiter.api.Assertions.*;

import com.Juppi.serve.comum.dominio.FalhaNegocio;
import com.Juppi.serve.identidade.dominio.*;

import org.junit.jupiter.api.Test;

class PoliticaPerfisTest {
    final PoliticaPerfis politica = new PoliticaPerfis();

    @Test
    void normalizaCamposOpcionaisEPreservaVersao() {
        var p =
                politica.normalizar(
                        new AtualizacaoProprietario(
                                "  Arena São João  ", "  ", "  +55 11 99999-9999  ", 4));
        assertEquals("Arena São João", p.razaoSocial());
        assertNull(p.nomeFantasia());
        assertEquals("+55 11 99999-9999", p.telefone());
        assertEquals(4, p.versao());
    }

    @Test
    void rejeitaNomeVazioOuControle() {
        assertThrows(FalhaNegocio.class, () -> politica.normalizar(new AtualizacaoAtleta(" ", 0)));
        assertThrows(
                FalhaNegocio.class,
                () -> politica.normalizar(new AtualizacaoAtleta("Nome\nInjetado", 0)));
    }

    @Test
    void limitaCamposSemAlterarDocumentoOuNascimento() {
        assertThrows(
                FalhaNegocio.class,
                () ->
                        politica.normalizar(
                                new AtualizacaoProprietario("Arena", "x".repeat(151), null, 0)));
        assertThrows(
                FalhaNegocio.class,
                () ->
                        politica.normalizar(
                                new AtualizacaoProprietario("Arena", null, "1".repeat(21), 0)));
        assertThrows(
                FalhaNegocio.class, () -> politica.normalizar(new AtualizacaoAtleta("Nome", -1)));
    }

    @Test
    void dadosPessoaisNaoAparecemEmToString() {
        assertFalse(
                new AtletaDetalhado(
                                java.util.UUID.randomUUID(),
                                "Nome privado",
                                "12345678901",
                                java.time.LocalDate.of(2000, 1, 1),
                                0,
                                null,
                                null)
                        .toString()
                        .contains("12345678901"));
        assertFalse(
                new AtualizacaoProprietario("Nome privado", null, "11999999999", 0)
                        .toString()
                        .contains("11999999999"));
    }
}
