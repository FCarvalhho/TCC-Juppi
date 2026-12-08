package com.Juppi.serve.administracao.aplicacao;

import com.Juppi.serve.comum.dominio.UnidadeDeTrabalho;
import com.Juppi.serve.identidade.dominio.CifradorSenha;
import com.Juppi.serve.identidade.dominio.PapelUsuario;
import com.Juppi.serve.identidade.dominio.PoliticaCadastro;
import com.Juppi.serve.identidade.dominio.RepositorioIdentidade;
import com.Juppi.serve.identidade.dominio.TipoEventoAutenticacao;

import java.util.UUID;

public final class ServicoAdministradorInicial implements InicializarAdministrador {
    private final RepositorioIdentidade usuarios;
    private final CifradorSenha senhas;
    private final PoliticaCadastro politica;
    private final UnidadeDeTrabalho transacoes;

    public ServicoAdministradorInicial(
            RepositorioIdentidade usuarios,
            CifradorSenha senhas,
            PoliticaCadastro politica,
            UnidadeDeTrabalho transacoes) {
        this.usuarios = usuarios;
        this.senhas = senhas;
        this.politica = politica;
        this.transacoes = transacoes;
    }

    @Override
    public void inicializar(String email, String senha) {
        transacoes.executar(() -> {
            usuarios.bloquearInicializacao();
            if (usuarios.existeAdministrador()) return null;
            String normalizado = politica.normalizarEmail(email);
            politica.validarSenha(senha);
            UUID id =
                    usuarios.criarConta(
                            normalizado, senhas.codificar(senha), PapelUsuario.ADMINISTRADOR, true);
            usuarios.evento(id, TipoEventoAutenticacao.CADASTRO);
            return null;
        });
    }
}
