package com.Juppi.serve.avaliacoes.persistencia;

import com.Juppi.serve.avaliacoes.dominio.*;
import com.Juppi.serve.comum.dominio.Paginacao;

import org.springframework.jdbc.core.*;
import org.springframework.stereotype.Repository;

import java.util.*;

@Repository
public class JdbcRepositorioAvaliacoes implements RepositorioAvaliacoes {
    private final JdbcTemplate banco;

    public JdbcRepositorioAvaliacoes(JdbcTemplate banco) {
        this.banco = banco;
    }

    private static final RowMapper<Avaliacao> MAPEADOR =
            (r, n) ->
                    new Avaliacao(
                            r.getObject("id", UUID.class),
                            r.getObject("reserva_id", UUID.class),
                            r.getObject("arena_id", UUID.class),
                            r.getInt("nota"),
                            r.getString("comentario"),
                            r.getTimestamp("criado_em").toInstant());

    public Avaliacao registrar(UUID atleta, UUID reserva, UUID arena, int nota, String comentario) {
        return banco.query(
                        "INSERT INTO avaliacoes.avaliacoes(atleta_id,reserva_id,arena_id,nota,comentario) VALUES(?,?,?,?,?) RETURNING *",
                        MAPEADOR,
                        atleta,
                        reserva,
                        arena,
                        nota,
                        comentario)
                .getFirst();
    }

    public List<Avaliacao> listar(UUID arena, UUID quadra, Paginacao pagina) {
        return banco.query(
                """
                SELECT av.* FROM avaliacoes.avaliacoes av JOIN reservas.reservas r ON r.id=av.reserva_id
                WHERE av.arena_id=? AND (?::uuid IS NULL OR r.quadra_id=?) AND av.excluido_em IS NULL
                ORDER BY av.criado_em DESC,av.id LIMIT ? OFFSET ?
                """,
                MAPEADOR,
                arena,
                quadra,
                quadra,
                Paginacao.TAMANHO,
                pagina.deslocamento());
    }

    public Reputacao reputacao(UUID arena, UUID quadra) {
        if (quadra == null)
            return banco.queryForObject(
                    "SELECT nota_media,quantidade_avaliacoes FROM avaliacoes.vw_reputacao_arenas WHERE arena_id=?",
                    (r, n) ->
                            new Reputacao(
                                    arena,
                                    r.getBigDecimal("nota_media"),
                                    r.getLong("quantidade_avaliacoes")),
                    arena);
        return banco.queryForObject(
                """
                SELECT round(avg(av.nota),2) AS media,count(*) AS quantidade
                FROM avaliacoes.avaliacoes av JOIN reservas.reservas r ON r.id=av.reserva_id
                WHERE av.arena_id=? AND (?::uuid IS NULL OR r.quadra_id=?) AND av.excluido_em IS NULL
                """,
                (r, n) ->
                        new Reputacao(
                                quadra == null ? arena : quadra,
                                r.getBigDecimal("media"),
                                r.getLong("quantidade")),
                arena,
                quadra,
                quadra);
    }
}
