package com.Juppi.serve.identidade.api;

import static com.Juppi.serve.comum.api.AtorAutenticado.id;
import static com.Juppi.serve.comum.dominio.CodigoErro.ENTRADA_INVALIDA;
import static com.Juppi.serve.comum.dominio.FalhaNegocio.exigir;

import com.Juppi.serve.identidade.api.dto.AtletaDetalhadoResponse;
import com.Juppi.serve.identidade.api.dto.AtualizarInteressesRequest;
import com.Juppi.serve.identidade.aplicacao.GerenciarPerfis;
import com.Juppi.serve.identidade.aplicacao.GerenciarPreferenciasAtleta;
import com.Juppi.serve.identidade.dominio.FotoAtleta;

import jakarta.validation.Valid;
import jakarta.validation.constraints.PositiveOrZero;

import org.springframework.http.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;

@RestController
@io.swagger.v3.oas.annotations.security.SecurityRequirement(name = "bearerAuth")
@RequestMapping("/api/v1/usuarios/eu/atleta")
@PreAuthorize("hasRole('ATLETA')")
public class PreferenciasAtletaController {
    private final GerenciarPreferenciasAtleta preferencias;
    private final GerenciarPerfis perfis;

    public PreferenciasAtletaController(
            GerenciarPreferenciasAtleta preferencias, GerenciarPerfis perfis) {
        this.preferencias = preferencias;
        this.perfis = perfis;
    }

    @PutMapping("/interesses")
    public AtletaDetalhadoResponse interesses(
            Authentication a, @Valid @RequestBody AtualizarInteressesRequest dados) {
        preferencias.atualizarInteresses(id(a), dados.esporteIds(), dados.versao());
        return resposta(a);
    }

    @PutMapping(value = "/foto", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public AtletaDetalhadoResponse foto(
            Authentication a,
            @RequestPart("foto") MultipartFile arquivo,
            @RequestParam @PositiveOrZero long versao)
            throws IOException {
        exigir(
                arquivo.getSize() > 0 && arquivo.getSize() <= 2097152,
                ENTRADA_INVALIDA,
                "A foto deve ter até 2 MB.");
        preferencias.atualizarFoto(
                id(a), new FotoAtleta(arquivo.getBytes(), arquivo.getContentType()), versao);
        return resposta(a);
    }

    @GetMapping("/foto")
    public ResponseEntity<byte[]> foto(Authentication a) {
        var foto = preferencias.foto(id(a));
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(foto.tipo()))
                .cacheControl(CacheControl.noStore())
                .header("Content-Disposition", "inline; filename=foto")
                .body(foto.conteudo());
    }

    @DeleteMapping("/foto")
    public AtletaDetalhadoResponse removerFoto(
            Authentication a, @RequestParam @PositiveOrZero long versao) {
        preferencias.removerFoto(id(a), versao);
        return resposta(a);
    }

    private AtletaDetalhadoResponse resposta(Authentication a) {
        return AtletaDetalhadoResponse.de(
                perfis.consultarAtleta(id(a)), preferencias.consultar(id(a)));
    }
}
