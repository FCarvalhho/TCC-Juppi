package com.Juppi.serve.identidade.aplicacao;

import static com.Juppi.serve.comum.dominio.CodigoErro.CREDENCIAIS_INVALIDAS;
import static com.Juppi.serve.comum.dominio.CodigoErro.ENTRADA_INVALIDA;
import static com.Juppi.serve.comum.dominio.FalhaNegocio.exigir;

import com.Juppi.serve.comum.dominio.FalhaNegocio;
import com.Juppi.serve.comum.dominio.UnidadeDeTrabalho;
import com.Juppi.serve.identidade.dominio.Acesso;
import com.Juppi.serve.identidade.dominio.CifradorSenha;
import com.Juppi.serve.identidade.dominio.PoliticaCadastro;
import com.Juppi.serve.identidade.dominio.RepositorioIdentidade;
import com.Juppi.serve.identidade.dominio.TipoEventoAutenticacao;

import java.time.Clock;
import java.util.UUID;

public final class ServicoAutenticacao implements Autenticar {
    private final RepositorioIdentidade usuarios;
    private final GerenciarSessoes sessoes;
    private final CifradorSenha senhas;
    private final PoliticaCadastro politica;
    private final UnidadeDeTrabalho transacoes;
    private final Clock relogio;
    private final String hashFicticio;

    public ServicoAutenticacao(
            RepositorioIdentidade usuarios,
            GerenciarSessoes sessoes,
            CifradorSenha senhas,
            PoliticaCadastro politica,
            UnidadeDeTrabalho transacoes,
            Clock relogio) {
        this.usuarios = usuarios;
        this.sessoes = sessoes;
        this.senhas = senhas;
        this.politica = politica;
        this.transacoes = transacoes;
        this.relogio = relogio;
        this.hashFicticio = senhas.codificar("senha-interna-conta-inexistente");
    }

    @Override
    public Acesso login(String email, String senha) {
        exigir(
                senha != null && !senha.isBlank() && senha.length() <= 128,
                ENTRADA_INVALIDA,
                "Credenciais inválidas.");
        var encontrada = usuarios.credencial(politica.normalizarEmail(email));
        if (encontrada.isEmpty()) {
            senhas.confere(senha, hashFicticio);
            transacoes.executar(() -> {
                usuarios.evento(null, TipoEventoAutenticacao.LOGIN_FALHA);
                return null;
            });
            throw invalidas();
        }
        var conta = encontrada.get();
        if (!conta.ativo()
                || conta.bloqueadoAte() != null
                        && conta.bloqueadoAte().isAfter(relogio.instant())) {
            transacoes.executar(() -> {
                usuarios.evento(conta.id(), TipoEventoAutenticacao.LOGIN_FALHA);
                return null;
            });
            throw invalidas();
        }
        if (!senhas.confere(senha, conta.hashSenha())) {
            // A gravação da falha confirma antes do lançamento da exceção de autenticação.
            transacoes.executar(() -> {
                usuarios.registrarFalha(conta.id());
                return null;
            });
            throw invalidas();
        }
        return transacoes.executar(() -> {
            usuarios.registrarSucesso(conta.id());
            var sessao = sessoes.criar(conta.id());
            return new Acesso(
                    conta.id(),
                    conta.email(),
                    usuarios.papeis(conta.id()),
                    sessao.token(),
                    "Bearer",
                    sessao.expiraEm());
        });
    }

    @Override
    public void logout(UUID usuario, String token) {
        transacoes.executar(() -> {
            if (sessoes.revogar(usuario, token))
                usuarios.evento(usuario, TipoEventoAutenticacao.LOGOUT);
            return null;
        });
    }

    private FalhaNegocio invalidas() {
        return new FalhaNegocio(CREDENCIAIS_INVALIDAS, "E-mail ou senha inválidos.");
    }
}
