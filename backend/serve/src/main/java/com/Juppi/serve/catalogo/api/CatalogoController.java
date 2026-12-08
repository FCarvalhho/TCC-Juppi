package com.Juppi.serve.catalogo.api;

import static com.Juppi.serve.comum.api.AtorAutenticado.id;

import com.Juppi.serve.catalogo.api.dto.ArenaResponse;
import com.Juppi.serve.catalogo.api.dto.BuscaQuadraResponse;
import com.Juppi.serve.catalogo.api.dto.BuscaQuadrasRequest;
import com.Juppi.serve.catalogo.api.dto.DisponibilidadeResponse;
import com.Juppi.serve.catalogo.api.dto.EsporteResponse;
import com.Juppi.serve.catalogo.api.dto.QuadraResponse;
import com.Juppi.serve.catalogo.aplicacao.BuscarQuadras;
import com.Juppi.serve.catalogo.aplicacao.ConsultarCatalogo;
import com.Juppi.serve.catalogo.aplicacao.ConsultarDisponibilidade;

import jakarta.validation.Valid;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/catalogo")
public class CatalogoController {
    private final ConsultarCatalogo catalogo;
    private final ConsultarDisponibilidade disponibilidade;
    private final BuscarQuadras busca;

    public CatalogoController(
            ConsultarCatalogo catalogo,
            ConsultarDisponibilidade disponibilidade,
            BuscarQuadras busca) {
        this.catalogo = catalogo;
        this.disponibilidade = disponibilidade;
        this.busca = busca;
    }

    @GetMapping("/esportes")
    public List<EsporteResponse> esportes() {
        return catalogo.esportes().stream().map(EsporteResponse::de).toList();
    }

    @GetMapping("/arenas")
    public List<ArenaResponse> arenas(
            @RequestParam(defaultValue = "") String nome,
            @RequestParam(defaultValue = "") String cidade,
            @RequestParam(defaultValue = "0") int pagina) {
        return catalogo.arenas(nome, cidade, pagina).stream().map(ArenaResponse::de).toList();
    }

    @GetMapping("/busca")
    public List<ArenaResponse> buscarArenas(
            @RequestParam String termo,
            @RequestParam(defaultValue = "") String cidade,
            @RequestParam(defaultValue = "0") int pagina) {
        return catalogo.buscar(termo, cidade, pagina).stream().map(ArenaResponse::de).toList();
    }

    @GetMapping("/arenas/{id}")
    public ArenaResponse arena(@PathVariable UUID id) {
        return ArenaResponse.de(catalogo.arena(id));
    }

    @GetMapping("/arenas/{id}/quadras")
    public List<QuadraResponse> quadras(@PathVariable UUID id) {
        return catalogo.quadras(id).stream().map(QuadraResponse::de).toList();
    }

    @GetMapping("/quadras/{id}/disponibilidade")
    public List<DisponibilidadeResponse> disponibilidade(
            @PathVariable UUID id,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate data) {
        return disponibilidade.consultar(id, data).stream()
                .map(DisponibilidadeResponse::de)
                .toList();
    }

    @GetMapping("/quadras-disponiveis")
    public List<BuscaQuadraResponse> buscar(@Valid @ModelAttribute BuscaQuadrasRequest filtro) {
        return busca.buscar(filtro.paraDominio()).stream().map(BuscaQuadraResponse::de).toList();
    }
}
