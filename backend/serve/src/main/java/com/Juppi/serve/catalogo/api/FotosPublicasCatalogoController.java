package com.Juppi.serve.catalogo.api;

import com.Juppi.serve.catalogo.aplicacao.GerenciarFotosCatalogo;
import com.Juppi.serve.catalogo.dominio.TipoRecursoCatalogo;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/catalogo")
public class FotosPublicasCatalogoController {
    private final GerenciarFotosCatalogo fotos;

    public FotosPublicasCatalogoController(GerenciarFotosCatalogo fotos) {
        this.fotos = fotos;
    }

    @GetMapping("/arenas/{arena}/foto")
    public ResponseEntity<byte[]> arena(@PathVariable UUID arena) {
        return RespostaFotoCatalogo.de(fotos.consultarPublica(TipoRecursoCatalogo.ARENA, arena));
    }

    @GetMapping("/quadras/{quadra}/foto")
    public ResponseEntity<byte[]> quadra(@PathVariable UUID quadra) {
        return RespostaFotoCatalogo.de(fotos.consultarPublica(TipoRecursoCatalogo.QUADRA, quadra));
    }
}
