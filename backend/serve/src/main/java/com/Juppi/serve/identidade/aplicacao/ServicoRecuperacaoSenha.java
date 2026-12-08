package com.Juppi.serve.identidade.aplicacao;

import static com.Juppi.serve.comum.dominio.CodigoErro.ENTRADA_INVALIDA;
import static com.Juppi.serve.comum.dominio.FalhaNegocio.exigir;

import com.Juppi.serve.comum.dominio.FalhaNegocio;
import com.Juppi.serve.comum.dominio.UnidadeDeTrabalho;
import com.Juppi.serve.identidade.dominio.*;

import java.time.Clock;
import java.time.Duration;
import java.util.UUID;

public final class ServicoRecuperacaoSenha implements RecuperarSenha {
    private final RepositorioIdentidade identidade;
    private final RepositorioContas contas;
    private final RepositorioRecuperacaoSenha recuperacao;
    private final GeradorToken tokens;
    private final CifradorSenha senhas;
    private final EnviarRecuperacaoSenha envio;
    private final PoliticaCadastro politica;
    private final UnidadeDeTrabalho transacoes;
    private final Clock relogio;
    private final Duration validade;

    public ServicoRecuperacaoSenha(
            RepositorioIdentidade identidade,
            RepositorioContas contas,
            RepositorioRecuperacaoSenha recuperacao,
            GeradorToken tokens,
            CifradorSenha senhas,
            EnviarRecuperacaoSenha envio,
            PoliticaCadastro politica,
            UnidadeDeTrabalho transacoes,
            Clock relogio,
            Duration validade) {
        if (validade.isZero() || validade.isNegative())
            throw new IllegalArgumentException("Validade inválida.");
        this.identidade = identidade;
        this.contas = contas;
        this.recuperacao = recuperacao;
        this.tokens = tokens;
        this.senhas = senhas;
        this.envio = envio;
        this.politica = politica;
        this.transacoes = transacoes;
        this.relogio = relogio;
        this.validade = validade;
    }

    @Override
    public void solicitar(String email) {
        String normalizado = politica.normalizarEmail(email);
        var credencial = identidade.credencial(normalizado);
        if (credencial.isEmpty() || !credencial.get().ativo()) return;
        UUID usuario = credencial.get().id();
        String token = tokens.gerar();
        String hash = tokens.hash(token);
        boolean criado =
                transacoes.executar(() -> {
                    if (!contas.bloquearContaAtiva(usuario)) return false;
                    var agora = relogio.instant();
                    recuperacao.substituirToken(usuario, hash, agora, agora.plus(validade));
                    return true;
                });
        if (!criado) return;
        try {
            envio.enviar(normalizado, token);
        } catch (RuntimeException falha) {
            // Não revelar existência da conta nem registrar destinatário, link ou token em logs.
            transacoes.executar(() -> {
                recuperacao.registrarFalhaEnvio(usuario, hash);
                return null;
            });
        }
    }

    @Override
    public void redefinir(String token, String senha) {
        politica.validarSenha(senha);
        exigir(tokens.formatoValido(token), ENTRADA_INVALIDA, "Link inválido ou vencido.");
        String hash = tokens.hash(token);
        var encontrado =
                recuperacao
                        .localizar(hash)
                        .orElseThrow(() ->
                                new FalhaNegocio(ENTRADA_INVALIDA, "Link inválido ou vencido."));
        // A ordem conta -> token é a mesma da solicitação, evitando interbloqueios.
        String hashSenha = senhas.codificar(senha);
        transacoes.executar(() -> {
            exigir(
                    contas.bloquearContaAtiva(encontrado.usuarioId()),
                    ENTRADA_INVALIDA,
                    "Link inválido ou vencido.");
            var agora = relogio.instant();
            exigir(
                    recuperacao.consumir(hash, agora),
                    ENTRADA_INVALIDA,
                    "Link inválido ou vencido.");
            recuperacao.redefinirSenha(encontrado.usuarioId(), hashSenha, agora);
            return null;
        });
    }
}
