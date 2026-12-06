package com.Juppi.serve.catalogo.persistencia;

import com.Juppi.serve.catalogo.dominio.FotoCatalogo;
import com.Juppi.serve.catalogo.dominio.RepositorioFotosCatalogo;
import com.Juppi.serve.catalogo.dominio.TipoRecursoCatalogo;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public class JdbcRepositorioFotosCatalogo implements RepositorioFotosCatalogo {
    private final JdbcTemplate jdbc;

    public JdbcRepositorioFotosCatalogo(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    private static String tabela(TipoRecursoCatalogo tipo) {
        return switch (tipo) {
            case ARENA -> "catalogo.arenas";
            case QUADRA -> "catalogo.quadras";
        };
    }

    @Override
    public Optional<FotoCatalogo> buscar(TipoRecursoCatalogo tipo, UUID recurso) {
        return consultar(
                "SELECT foto_conteudo,foto_tipo,foto_versao FROM "
                        + tabela(tipo)
                        + " WHERE id=? AND excluido_em IS NULL AND foto_conteudo IS NOT NULL",
                recurso);
    }

    @Override
    public Optional<FotoCatalogo> buscarPublica(TipoRecursoCatalogo tipo, UUID recurso) {
        String consulta =
                tipo == TipoRecursoCatalogo.ARENA
                        ? """
                        SELECT a.foto_conteudo,a.foto_tipo,a.foto_versao
                        FROM catalogo.arenas a
                        """
                        : """
                        SELECT q.foto_conteudo,q.foto_tipo,q.foto_versao
                        FROM catalogo.quadras q JOIN catalogo.arenas a ON a.id=q.arena_id
                        """;
        consulta +=
                """
                JOIN identidade.proprietarios p ON p.id=a.proprietario_id
                JOIN identidade.usuarios u ON u.id=p.id
                WHERE a.ativa AND a.excluido_em IS NULL AND a.situacao_publicacao='PUBLICADA'
                AND p.situacao_validacao='APROVADA' AND p.excluido_em IS NULL
                AND u.ativo AND u.excluido_em IS NULL
                """;
        consulta +=
                tipo == TipoRecursoCatalogo.ARENA
                        ? " AND a.id=? AND a.foto_conteudo IS NOT NULL"
                        : " AND q.id=? AND q.ativa AND q.excluido_em IS NULL AND q.foto_conteudo IS"
                              + " NOT NULL";
        return consultar(consulta, recurso);
    }

    private Optional<FotoCatalogo> consultar(String consulta, UUID recurso) {
        return jdbc
                .query(
                        consulta,
                        (r, n) ->
                                new FotoCatalogo(
                                        r.getBytes("foto_conteudo"),
                                        r.getString("foto_tipo"),
                                        r.getLong("foto_versao")),
                        recurso)
                .stream()
                .findFirst();
    }

    @Override
    public long substituir(TipoRecursoCatalogo tipo, UUID recurso, FotoCatalogo foto) {
        return jdbc.queryForObject(
                "UPDATE "
                        + tabela(tipo)
                        + " SET foto_conteudo=?,foto_tipo=? WHERE id=? AND excluido_em IS NULL"
                        + " RETURNING foto_versao",
                Long.class,
                foto.conteudo(),
                foto.tipo(),
                recurso);
    }

    @Override
    public boolean remover(TipoRecursoCatalogo tipo, UUID recurso) {
        return jdbc.update(
                        "UPDATE "
                                + tabela(tipo)
                                + " SET foto_conteudo=NULL,foto_tipo=NULL WHERE id=? AND"
                                + " excluido_em IS NULL AND foto_conteudo IS NOT NULL",
                        recurso)
                == 1;
    }
}
