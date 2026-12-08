package com.Juppi.serve.administracao.api;

import static com.Juppi.serve.comum.api.AtorAutenticado.id;

import com.Juppi.serve.catalogo.api.dto.ModalidadeRequest;
import com.Juppi.serve.catalogo.api.dto.ModalidadeResponse;
import com.Juppi.serve.catalogo.aplicacao.GerenciarModalidades;

import io.swagger.v3.oas.annotations.security.SecurityRequirement;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/administracao/modalidades")
@PreAuthorize("hasRole('ADMINISTRADOR')")
@SecurityRequirement(name = "bearerAuth")
public class AdministracaoModalidadesController {
    private final GerenciarModalidades modalidades;

    public AdministracaoModalidadesController(GerenciarModalidades modalidades) {
        this.modalidades = modalidades;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ModalidadeResponse cadastrar(
            Authentication autenticacao, @Valid @RequestBody ModalidadeRequest dados) {
        return ModalidadeResponse.de(
                modalidades.cadastrarGlobal(id(autenticacao), dados.paraDominio()));
    }

    @GetMapping
    public List<ModalidadeResponse> listar(
            Authentication autenticacao,
            @RequestParam(defaultValue = "") String nome,
            @RequestParam(defaultValue = "0") int pagina) {
        return modalidades.listarAdministracao(id(autenticacao), nome, pagina).stream()
                .map(ModalidadeResponse::de)
                .toList();
    }
}
