package com.Juppi.serve.catalogo;

import static org.junit.jupiter.api.Assertions.*;

import com.Juppi.serve.catalogo.dominio.FotoCatalogo;
import com.Juppi.serve.catalogo.infraestrutura.ValidadorImagemCatalogo;
import com.Juppi.serve.comum.dominio.CodigoErro;
import com.Juppi.serve.comum.dominio.FalhaNegocio;

import org.junit.jupiter.api.Test;

import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.util.Arrays;

import javax.imageio.ImageIO;

class ValidadorImagemCatalogoTest {
    private final ValidadorImagemCatalogo validador = new ValidadorImagemCatalogo();

    private byte[] imagem(String formato, int largura, int altura) throws Exception {
        var saida = new ByteArrayOutputStream();
        assertTrue(
                ImageIO.write(
                        new BufferedImage(largura, altura, BufferedImage.TYPE_INT_RGB),
                        formato,
                        saida));
        return saida.toByteArray();
    }

    @Test
    void aceitaPngEJpegDecodificaveis() throws Exception {
        assertDoesNotThrow(
                () -> validador.validar(new FotoCatalogo(imagem("png", 2, 2), "image/png")));
        assertDoesNotThrow(
                () -> validador.validar(new FotoCatalogo(imagem("jpeg", 2, 2), "image/jpeg")));
    }

    @Test
    void rejeitaExtensaoOuMimeQueNaoCorrespondamAoConteudo() throws Exception {
        byte[] png = imagem("png", 2, 2);
        assertThrows(
                FalhaNegocio.class, () -> validador.validar(new FotoCatalogo(png, "image/jpeg")));
        assertThrows(
                FalhaNegocio.class,
                () -> validador.validar(new FotoCatalogo(png, "image/svg+xml")));
    }

    @Test
    void rejeitaArquivoFalsoOuTruncadoMesmoComAssinaturaDePng() {
        byte[] apenasAssinatura = {(byte) 137, 80, 78, 71, 13, 10, 26, 10};
        var erro =
                assertThrows(
                        FalhaNegocio.class,
                        () -> validador.validar(new FotoCatalogo(apenasAssinatura, "image/png")));
        assertEquals(CodigoErro.ENTRADA_INVALIDA, erro.codigo());
    }

    @Test
    void respeitaLimiteExatoDeDoisMegabytes() throws Exception {
        byte[] png = imagem("png", 2, 2);
        assertDoesNotThrow(() ->
                validador.validar(
                        new FotoCatalogo(
                                Arrays.copyOf(png, FotoCatalogo.LIMITE_BYTES), "image/png")));
        assertThrows(
                FalhaNegocio.class,
                () ->
                        validador.validar(
                                new FotoCatalogo(
                                        Arrays.copyOf(png, FotoCatalogo.LIMITE_BYTES + 1),
                                        "image/png")));
        assertThrows(
                FalhaNegocio.class,
                () -> validador.validar(new FotoCatalogo(new byte[0], "image/png")));
    }

    @Test
    void rejeitaDimensaoExcessivaAntesDeDecodificarPixels() throws Exception {
        byte[] png = imagem("png", 4097, 1);
        assertThrows(
                FalhaNegocio.class, () -> validador.validar(new FotoCatalogo(png, "image/png")));
    }

    @Test
    void protegeConteudoContraMutacaoExternaELogs() {
        byte[] original = {1, 2, 3};
        var foto = new FotoCatalogo(original, "image/png", 1);
        original[0] = 9;
        foto.conteudo()[1] = 9;
        assertArrayEquals(new byte[] {1, 2, 3}, foto.conteudo());
        assertFalse(foto.toString().contains("[1, 2, 3]"));
    }
}
