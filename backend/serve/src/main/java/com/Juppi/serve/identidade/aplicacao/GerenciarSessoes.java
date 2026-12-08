package com.Juppi.serve.identidade.aplicacao;

import com.Juppi.serve.identidade.dominio.SessaoCriada;
import com.Juppi.serve.identidade.dominio.UsuarioAtivo;

import java.util.Optional;
import java.util.UUID;

public interface GerenciarSessoes {

    SessaoCriada criar(UUID usuario);

    Optional<UsuarioAtivo> localizar(String token);

    boolean revogar(UUID usuario, String token);
}
