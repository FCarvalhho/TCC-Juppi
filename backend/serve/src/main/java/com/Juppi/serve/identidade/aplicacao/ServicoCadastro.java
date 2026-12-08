package com.Juppi.serve.identidade.aplicacao;

import com.Juppi.serve.comum.dominio.UnidadeDeTrabalho;
import com.Juppi.serve.identidade.dominio.CadastroCriado;
import com.Juppi.serve.identidade.dominio.CifradorSenha;
import com.Juppi.serve.identidade.dominio.DadosAtleta;
import com.Juppi.serve.identidade.dominio.DadosProprietario;
import com.Juppi.serve.identidade.dominio.PapelUsuario;
import com.Juppi.serve.identidade.dominio.PoliticaCadastro;
import com.Juppi.serve.identidade.dominio.RepositorioIdentidade;
import com.Juppi.serve.identidade.dominio.TipoEventoAutenticacao;

import java.util.UUID;

public final class ServicoCadastro implements CadastrarUsuarios {
    private final RepositorioIdentidade usuarios;
    private final CifradorSenha senhas;
    private final PoliticaCadastro politica;
    private final UnidadeDeTrabalho transacoes;

    public ServicoCadastro(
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
    public CadastroCriado atleta(String email, String senha, DadosAtleta dados) {
        String normalizado = politica.normalizarEmail(email);
        politica.validarSenha(senha);
        politica.validarAtleta(dados);
        String hash = senhas.codificar(senha);
        return transacoes.executar(() -> {
            UUID id = usuarios.criarConta(normalizado, hash, PapelUsuario.ATLETA, false);
            usuarios.adicionarAtleta(id, dados);
            usuarios.evento(id, TipoEventoAutenticacao.CADASTRO);
            return new CadastroCriado(id, usuarios.papeis(id));
        });
    }

    @Override
    public CadastroCriado proprietario(String email, String senha, DadosProprietario dados) {
        String normalizado = politica.normalizarEmail(email);
        politica.validarSenha(senha);
        politica.validarProprietario(dados);
        String hash = senhas.codificar(senha);
        return transacoes.executar(() -> {
            UUID id = usuarios.criarConta(normalizado, hash, PapelUsuario.PROPRIETARIO, false);
            usuarios.adicionarProprietario(id, dados);
            usuarios.evento(id, TipoEventoAutenticacao.CADASTRO);
            return new CadastroCriado(id, usuarios.papeis(id));
        });
    }
}
