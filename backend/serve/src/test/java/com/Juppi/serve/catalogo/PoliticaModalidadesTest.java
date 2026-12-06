package com.Juppi.serve.catalogo;

import static org.junit.jupiter.api.Assertions.*;

import com.Juppi.serve.catalogo.dominio.DadosModalidade;
import com.Juppi.serve.catalogo.dominio.PoliticaModalidades;
import com.Juppi.serve.comum.dominio.FalhaNegocio;

import org.junit.jupiter.api.Test;

class PoliticaModalidadesTest {
    private final PoliticaModalidades politica = new PoliticaModalidades();

    @Test
    void normalizaEspacosEUnicodeSemPerderNomeDeExibicao() {
        var normalizado =
                politica.normalizar(
                        new DadosModalidade("  Vo\u0302lei   de\tAreia  ", " Descrição "));
        assertEquals("Vôlei de Areia", normalizado.nome());
        assertEquals("Descrição", normalizado.descricao());
    }

    @Test
    void rejeitaNomesVaziosOuExcessivosEConservaDescricaoOpcional() {
        assertThrows(FalhaNegocio.class, () -> politica.normalizar(null));
        assertThrows(FalhaNegocio.class, () -> politica.normalizar(new DadosModalidade(" ", null)));
        assertThrows(
                FalhaNegocio.class,
                () -> politica.normalizar(new DadosModalidade("x".repeat(51), null)));
        assertThrows(
                FalhaNegocio.class,
                () -> politica.normalizar(new DadosModalidade("Padbol", "x".repeat(151))));
        assertNull(politica.normalizar(new DadosModalidade("Padbol", " ")).descricao());
    }

    @Test
    void aceitaListagemSemFiltroMasRecusaFiltroExcessivo() {
        assertEquals("", politica.filtro("   "));
        assertEquals("Beach Tennis", politica.filtro(" Beach   Tennis "));
        assertThrows(FalhaNegocio.class, () -> politica.filtro("x".repeat(101)));
    }
}
