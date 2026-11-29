package com.Juppi.serve.identidade.dominio;

import java.util.UUID;

public interface ConsultarPendenciasPerfil {
    boolean possuiPendencias(UUID usuario, PapelUsuario perfil);
}
