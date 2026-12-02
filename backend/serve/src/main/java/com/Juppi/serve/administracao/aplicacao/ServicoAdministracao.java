package com.Juppi.serve.administracao.aplicacao;

import static com.Juppi.serve.comum.dominio.CodigoErro.CONFLITO;
import static com.Juppi.serve.comum.dominio.CodigoErro.NAO_ENCONTRADO;
import static com.Juppi.serve.comum.dominio.FalhaNegocio.exigir;

import com.Juppi.serve.catalogo.dominio.Arena;
import com.Juppi.serve.catalogo.dominio.RepositorioArenas;
import com.Juppi.serve.catalogo.dominio.RepositorioQuadras;
import com.Juppi.serve.catalogo.dominio.SituacaoPublicacao;
import com.Juppi.serve.comum.dominio.FalhaNegocio;
import com.Juppi.serve.comum.dominio.Paginacao;
import com.Juppi.serve.comum.dominio.UnidadeDeTrabalho;
import com.Juppi.serve.identidade.dominio.ProprietarioResumo;
import com.Juppi.serve.identidade.dominio.RepositorioIdentidade;
import com.Juppi.serve.identidade.dominio.SituacaoValidacao;

import java.time.Clock;
import java.util.List;
import java.util.UUID;

public final class ServicoAdministracao implements AdministrarCatalogo {
    private final RepositorioIdentidade usuarios;
    private final RepositorioArenas arenas;
    private final RepositorioQuadras quadras;
    private final UnidadeDeTrabalho transacoes;
    private final Clock relogio;

    public ServicoAdministracao(
            RepositorioIdentidade usuarios,
            RepositorioArenas arenas,
            RepositorioQuadras quadras,
            UnidadeDeTrabalho transacoes,
            Clock relogio) {
        this.usuarios = usuarios;
        this.arenas = arenas;
        this.quadras = quadras;
        this.transacoes = transacoes;
        this.relogio = relogio;
    }

    @Override
    public List<ProprietarioResumo> proprietarios(int pagina) {
        return usuarios.listarProprietarios(new Paginacao(pagina));
    }

    @Override
    public List<Arena> arenas(int pagina) {
        return arenas.listarAdministrativas(new Paginacao(pagina));
    }

    @Override
    public void aprovarProprietario(UUID admin, UUID id) {
        decidirProprietario(admin, id, SituacaoValidacao.APROVADA, null);
    }

    @Override
    public void rejeitarProprietario(UUID admin, UUID id, String motivo) {
        decidirProprietario(admin, id, SituacaoValidacao.REJEITADA, motivo);
    }

    private void decidirProprietario(
            UUID admin, UUID id, SituacaoValidacao situacao, String motivo) {
        transacoes.executar(() -> {
            exigir(
                    usuarios.decidirProprietario(id, admin, situacao, motivo, relogio.instant()),
                    NAO_ENCONTRADO,
                    "Proprietário não encontrado.");
            return null;
        });
    }

    @Override
    public void aprovarArena(UUID admin, UUID id) {
        transacoes.executar(() -> {
            var arena = arenas.bloquear(id).orElseThrow(() -> FalhaNegocio.naoEncontrado("Arena"));
            exigir(
                    usuarios.situacaoProprietario(arena.proprietarioId()).orElse(null)
                            == SituacaoValidacao.APROVADA,
                    CONFLITO,
                    "Aprove primeiro o proprietário da arena.");
            exigir(
                    quadras.haQuadraPublicavel(id),
                    CONFLITO,
                    "Cadastre uma quadra com modalidade e horários antes da publicação.");
            arenas.decidir(id, SituacaoPublicacao.PUBLICADA, admin, relogio.instant());
            return null;
        });
    }

    @Override
    public void rejeitarArena(UUID admin, UUID id) {
        transacoes.executar(() -> {
            arenas.bloquear(id).orElseThrow(() -> FalhaNegocio.naoEncontrado("Arena"));
            arenas.decidir(id, SituacaoPublicacao.REJEITADA, null, null);
            return null;
        });
    }
}
