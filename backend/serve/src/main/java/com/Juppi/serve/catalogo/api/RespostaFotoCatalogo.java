package com.Juppi.serve.catalogo.api;

import com.Juppi.serve.catalogo.dominio.FotoCatalogo;

import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;

final class RespostaFotoCatalogo {
    private RespostaFotoCatalogo() {}

    static ResponseEntity<byte[]> de(FotoCatalogo foto) {
        byte[] conteudo = foto.conteudo();
        String extensao = "image/png".equals(foto.tipo()) ? "png" : "jpg";
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(foto.tipo()))
                .contentLength(conteudo.length)
                .cacheControl(CacheControl.noStore())
                .header("Content-Disposition", "inline; filename=foto." + extensao)
                .body(conteudo);
    }
}
