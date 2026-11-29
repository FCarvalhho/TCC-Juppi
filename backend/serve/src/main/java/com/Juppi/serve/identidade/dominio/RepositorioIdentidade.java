package com.Juppi.serve.identidade.dominio;

import com.Juppi.serve.comum.dominio.Paginacao;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface RepositorioIdentidade {

    Optional<Credencial> credencial(String email);

    UUID criarConta(String email, String hashSenha, PapelUsuario papel, boolean emailConfirmado);

    void adicionarAtleta(UUID usuario, DadosAtleta dados);

    void adicionarProprietario(UUID usuario, DadosProprietario dados);

    List<PapelUsuario> papeis(UUID usuario);

    Optional<Perfil> perfil(UUID usuario);

    boolean possuiAtleta(UUID usuario);

    boolean possuiProprietario(UUID usuario);

    Optional<SituacaoValidacao> situacaoProprietario(UUID usuario);

    void registrarFalha(UUID usuario);

    void registrarSucesso(UUID usuario);

    void evento(UUID usuario, TipoEventoAutenticacao tipo);

    List<ProprietarioResumo> listarProprietarios(Paginacao pagina);

    boolean decidirProprietario(
            UUID usuario,
            UUID administrador,
            SituacaoValidacao situacao,
            String motivo,
            Instant instante);

    void bloquearInicializacao();

    boolean existeAdministrador();
}
