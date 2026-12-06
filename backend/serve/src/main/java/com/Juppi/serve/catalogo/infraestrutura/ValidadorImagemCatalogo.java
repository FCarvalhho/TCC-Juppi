package com.Juppi.serve.catalogo.infraestrutura;

import static com.Juppi.serve.comum.dominio.CodigoErro.ENTRADA_INVALIDA;
import static com.Juppi.serve.comum.dominio.FalhaNegocio.exigir;

import com.Juppi.serve.catalogo.dominio.FotoCatalogo;
import com.Juppi.serve.catalogo.dominio.ValidarFotoCatalogo;
import com.Juppi.serve.comum.dominio.FalhaNegocio;

import org.springframework.stereotype.Component;

import java.io.ByteArrayInputStream;
import java.io.IOException;

import javax.imageio.ImageIO;
import javax.imageio.stream.MemoryCacheImageInputStream;

@Component
public final class ValidadorImagemCatalogo implements ValidarFotoCatalogo {
    private static final int LIMITE_DIMENSAO = 4096;

    @Override
    public void validar(FotoCatalogo foto) {
        exigir(foto != null, ENTRADA_INVALIDA, "Envie a foto principal.");
        byte[] conteudo = foto.conteudo();
        exigir(
                conteudo.length > 0 && conteudo.length <= FotoCatalogo.LIMITE_BYTES,
                ENTRADA_INVALIDA,
                "A foto deve ter até 2 MB.");
        exigir(
                "image/png".equals(foto.tipo()) || "image/jpeg".equals(foto.tipo()),
                ENTRADA_INVALIDA,
                "Use foto PNG ou JPEG válida.");
        try (var entrada = new MemoryCacheImageInputStream(new ByteArrayInputStream(conteudo))) {
            var leitores = ImageIO.getImageReaders(entrada);
            exigir(leitores.hasNext(), ENTRADA_INVALIDA, "Use foto PNG ou JPEG válida.");
            var leitor = leitores.next();
            try {
                leitor.setInput(entrada, true, true);
                String formato = leitor.getFormatName();
                exigir(
                        ("PNG".equalsIgnoreCase(formato) && "image/png".equals(foto.tipo()))
                                || ("JPEG".equalsIgnoreCase(formato)
                                        && "image/jpeg".equals(foto.tipo())),
                        ENTRADA_INVALIDA,
                        "O conteúdo da foto não corresponde ao formato informado.");
                int largura = leitor.getWidth(0);
                int altura = leitor.getHeight(0);
                exigir(
                        largura > 0
                                && altura > 0
                                && largura <= LIMITE_DIMENSAO
                                && altura <= LIMITE_DIMENSAO,
                        ENTRADA_INVALIDA,
                        "A foto deve ter no máximo 4096 por 4096 pixels.");
                exigir(leitor.read(0) != null, ENTRADA_INVALIDA, "Use foto PNG ou JPEG válida.");
            } finally {
                leitor.dispose();
            }
        } catch (IOException | IllegalArgumentException erro) {
            throw new FalhaNegocio(ENTRADA_INVALIDA, "Use foto PNG ou JPEG válida.");
        }
    }
}
