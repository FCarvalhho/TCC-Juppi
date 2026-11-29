package com.Juppi.serve.identidade.dominio;

import java.util.List;
import java.util.UUID;

public interface RegistrarAuditoriaPerfil {
    void registrar(
            UUID usuario, PapelUsuario perfil, TipoAcaoPerfil acao, List<String> camposAlterados);
}
