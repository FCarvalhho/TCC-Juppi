package com.Juppi.serve.catalogo.api;

import com.Juppi.serve.catalogo.api.dto.ModalidadeResponse;
import com.Juppi.serve.catalogo.aplicacao.GerenciarModalidades;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1/catalogo/modalidades")
public class ModalidadesPublicasController {
    private final GerenciarModalidades modalidades;

    public ModalidadesPublicasController(GerenciarModalidades modalidades) {
        this.modalidades = modalidades;
    }

    @GetMapping
    public List<ModalidadeResponse> listar(
            @RequestParam(defaultValue = "") String nome,
            @RequestParam(defaultValue = "0") int pagina) {
        return modalidades.listarPublicas(nome, pagina).stream()
                .map(ModalidadeResponse::de)
                .toList();
    }
}
