package com.Juppi.serve.catalogo.dominio;

import java.util.List;
import java.util.UUID;

public interface RegistrarAuditoriaCatalogo {
    void registrar(
            UUID usuario,
            TipoRecursoCatalogo tipo,
            UUID recurso,
            TipoAcaoCatalogo acao,
            List<String> camposAlterados);
}
