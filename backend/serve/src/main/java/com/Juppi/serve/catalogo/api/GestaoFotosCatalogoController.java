package com.Juppi.serve.catalogo.api;

import static com.Juppi.serve.comum.api.AtorAutenticado.id;
import static com.Juppi.serve.comum.dominio.CodigoErro.ENTRADA_INVALIDA;
import static com.Juppi.serve.comum.dominio.FalhaNegocio.exigir;

import com.Juppi.serve.catalogo.api.dto.FotoPrincipalResponse;
import com.Juppi.serve.catalogo.aplicacao.GerenciarFotosCatalogo;
import com.Juppi.serve.catalogo.dominio.FotoCatalogo;
import com.Juppi.serve.catalogo.dominio.TipoRecursoCatalogo;

import io.swagger.v3.oas.annotations.security.SecurityRequirement;

import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/gestao")
@PreAuthorize("hasRole('PROPRIETARIO')")
@SecurityRequirement(name = "bearerAuth")
public class GestaoFotosCatalogoController {
    private final GerenciarFotosCatalogo fotos;

    public GestaoFotosCatalogoController(GerenciarFotosCatalogo fotos) {
        this.fotos = fotos;
    }

    @PutMapping(value = "/arenas/{arena}/foto", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public FotoPrincipalResponse enviarArena(
            Authentication autenticacao,
            @PathVariable UUID arena,
            @RequestPart("foto") MultipartFile arquivo)
            throws IOException {
        return enviar(autenticacao, TipoRecursoCatalogo.ARENA, arena, arquivo);
    }

    @PutMapping(value = "/quadras/{quadra}/foto", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public FotoPrincipalResponse enviarQuadra(
            Authentication autenticacao,
            @PathVariable UUID quadra,
            @RequestPart("foto") MultipartFile arquivo)
            throws IOException {
        return enviar(autenticacao, TipoRecursoCatalogo.QUADRA, quadra, arquivo);
    }

    @GetMapping("/arenas/{arena}/foto")
    public ResponseEntity<byte[]> consultarArena(
            Authentication autenticacao, @PathVariable UUID arena) {
        return consultar(autenticacao, TipoRecursoCatalogo.ARENA, arena);
    }

    @GetMapping("/quadras/{quadra}/foto")
    public ResponseEntity<byte[]> consultarQuadra(
            Authentication autenticacao, @PathVariable UUID quadra) {
        return consultar(autenticacao, TipoRecursoCatalogo.QUADRA, quadra);
    }

    @DeleteMapping("/arenas/{arena}/foto")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void removerArena(Authentication autenticacao, @PathVariable UUID arena) {
        fotos.remover(id(autenticacao), TipoRecursoCatalogo.ARENA, arena);
    }

    @DeleteMapping("/quadras/{quadra}/foto")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void removerQuadra(Authentication autenticacao, @PathVariable UUID quadra) {
        fotos.remover(id(autenticacao), TipoRecursoCatalogo.QUADRA, quadra);
    }

    private FotoPrincipalResponse enviar(
            Authentication autenticacao,
            TipoRecursoCatalogo tipo,
            UUID recurso,
            MultipartFile arquivo)
            throws IOException {
        exigir(
                !arquivo.isEmpty() && arquivo.getSize() <= FotoCatalogo.LIMITE_BYTES,
                ENTRADA_INVALIDA,
                "A foto deve ter até 2 MB.");
        long versao =
                fotos.atualizar(
                        id(autenticacao),
                        tipo,
                        recurso,
                        new FotoCatalogo(arquivo.getBytes(), arquivo.getContentType()));
        return FotoPrincipalResponse.de(tipo, recurso, versao);
    }

    private ResponseEntity<byte[]> consultar(
            Authentication autenticacao, TipoRecursoCatalogo tipo, UUID recurso) {
        return RespostaFotoCatalogo.de(
                fotos.consultarDoProprietario(id(autenticacao), tipo, recurso));
    }
}
