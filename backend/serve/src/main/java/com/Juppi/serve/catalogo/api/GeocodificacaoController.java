package com.Juppi.serve.catalogo.api;

import com.Juppi.serve.catalogo.api.dto.EnderecoGeocodificadoResponse;
import com.Juppi.serve.catalogo.aplicacao.GeocodificarEndereco;

import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@io.swagger.v3.oas.annotations.security.SecurityRequirement(name = "bearerAuth")
@RequestMapping("/api/v1/localizacao")
public class GeocodificacaoController {
    private final GeocodificarEndereco localizacao;

    public GeocodificacaoController(GeocodificarEndereco localizacao) {
        this.localizacao = localizacao;
    }

    @GetMapping("/geocodificar")
    public List<EnderecoGeocodificadoResponse> buscar(@RequestParam String endereco) {
        return localizacao.buscar(endereco).stream()
                .map(EnderecoGeocodificadoResponse::de)
                .toList();
    }
}
