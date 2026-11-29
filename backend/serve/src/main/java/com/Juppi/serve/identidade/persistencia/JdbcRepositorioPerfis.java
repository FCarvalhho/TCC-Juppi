package com.Juppi.serve.identidade.persistencia;

import com.Juppi.serve.identidade.dominio.AtletaDetalhado;
import com.Juppi.serve.identidade.dominio.AtualizacaoAtleta;
import com.Juppi.serve.identidade.dominio.AtualizacaoProprietario;
import com.Juppi.serve.identidade.dominio.PapelUsuario;
import com.Juppi.serve.identidade.dominio.ProprietarioDetalhado;
import com.Juppi.serve.identidade.dominio.RepositorioPerfis;
import com.Juppi.serve.identidade.dominio.SituacaoValidacao;
import com.Juppi.serve.identidade.dominio.TipoDocumento;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public class JdbcRepositorioPerfis implements RepositorioPerfis {
    private final JdbcTemplate banco;

    public JdbcRepositorioPerfis(JdbcTemplate banco) {
        this.banco = banco;
    }

    @Override
    public Optional<AtletaDetalhado> buscarAtleta(UUID usuario) {
        return banco
                .query(
                        """
                        SELECT a.id,a.nome_completo,a.cpf,a.data_nascimento,a.versao,a.criado_em,a.atualizado_em FROM identidade.atletas a JOIN identidade.usuarios u ON u.id=a.id
                        WHERE a.id=? AND a.excluido_em IS NULL AND u.ativo AND u.excluido_em IS NULL
                        """,
                        (registro, linha) ->
                                new AtletaDetalhado(
                                        registro.getObject("id", UUID.class),
                                        registro.getString("nome_completo"),
                                        registro.getString("cpf"),
                                        registro.getDate("data_nascimento").toLocalDate(),
                                        registro.getLong("versao"),
                                        registro.getTimestamp("criado_em").toInstant(),
                                        registro.getTimestamp("atualizado_em") == null
                                                ? null
                                                : registro.getTimestamp("atualizado_em")
                                                        .toInstant()),
                        usuario)
                .stream()
                .findFirst();
    }

    @Override
    public Optional<ProprietarioDetalhado> buscarProprietario(UUID usuario) {
        return banco
                .query(
                        """
                        SELECT p.id,p.razao_social,p.nome_fantasia,p.tipo_documento,p.numero_documento,
                            p.telefone,p.situacao_validacao,p.motivo_validacao,p.versao,p.criado_em,p.atualizado_em
                        FROM identidade.proprietarios p JOIN identidade.usuarios u ON u.id=p.id
                        WHERE p.id=? AND p.excluido_em IS NULL AND u.ativo AND u.excluido_em IS NULL
                        """,
                        (registro, linha) ->
                                new ProprietarioDetalhado(
                                        registro.getObject("id", UUID.class),
                                        registro.getString("razao_social"),
                                        registro.getString("nome_fantasia"),
                                        TipoDocumento.valueOf(registro.getString("tipo_documento")),
                                        registro.getString("numero_documento"),
                                        registro.getString("telefone"),
                                        SituacaoValidacao.valueOf(
                                                registro.getString("situacao_validacao")),
                                        registro.getString("motivo_validacao"),
                                        registro.getLong("versao"),
                                        registro.getTimestamp("criado_em").toInstant(),
                                        registro.getTimestamp("atualizado_em") == null
                                                ? null
                                                : registro.getTimestamp("atualizado_em")
                                                        .toInstant()),
                        usuario)
                .stream()
                .findFirst();
    }

    @Override
    public boolean atualizarAtleta(UUID usuario, AtualizacaoAtleta dados) {
        return banco.update(
                        "UPDATE identidade.atletas SET nome_completo=? WHERE id=? AND versao=? AND"
                                + " excluido_em IS NULL",
                        dados.nomeCompleto(),
                        usuario,
                        dados.versao())
                == 1;
    }

    @Override
    public boolean atualizarProprietario(
            UUID usuario, AtualizacaoProprietario dados, boolean novaAprovacao) {
        return banco.update(
                        """
                        UPDATE identidade.proprietarios SET razao_social=?,nome_fantasia=?,telefone=?,
                            situacao_validacao=CASE WHEN ? THEN 'PENDENTE'::identidade.situacao_validacao ELSE situacao_validacao END,
                            validado_por_usuario_id=CASE WHEN ? THEN NULL ELSE validado_por_usuario_id END,
                            validado_em=CASE WHEN ? THEN NULL ELSE validado_em END,
                            motivo_validacao=CASE WHEN ? THEN NULL ELSE motivo_validacao END
                        WHERE id=? AND versao=? AND excluido_em IS NULL
                        """,
                        dados.razaoSocial(),
                        dados.nomeFantasia(),
                        dados.telefone(),
                        novaAprovacao,
                        novaAprovacao,
                        novaAprovacao,
                        novaAprovacao,
                        usuario,
                        dados.versao())
                == 1;
    }

    @Override
    public boolean desativarPerfil(UUID usuario, PapelUsuario perfil, long versao) {
        String sql =
                switch (perfil) {
                    case ATLETA ->
                            "UPDATE identidade.atletas SET excluido_em=clock_timestamp() WHERE id=?"
                                    + " AND versao=? AND excluido_em IS NULL";
                    case PROPRIETARIO ->
                            "UPDATE identidade.proprietarios SET excluido_em=clock_timestamp()"
                                    + " WHERE id=? AND versao=? AND excluido_em IS NULL";
                    default ->
                            throw new IllegalArgumentException(
                                    "Perfil não permitido nesta operação.");
                };
        return banco.update(sql, usuario, versao) == 1;
    }
}
