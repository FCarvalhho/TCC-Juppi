package com.Juppi.serve.catalogo.persistencia;

import com.Juppi.serve.catalogo.dominio.AbrangenciaModalidade;
import com.Juppi.serve.catalogo.dominio.DadosModalidade;
import com.Juppi.serve.catalogo.dominio.Modalidade;
import com.Juppi.serve.catalogo.dominio.RepositorioModalidades;
import com.Juppi.serve.comum.dominio.Paginacao;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public class JdbcRepositorioModalidades implements RepositorioModalidades {
    private final JdbcTemplate banco;
    private static final RowMapper<Modalidade> MAPEADOR =
            (r, n) ->
                    new Modalidade(
                            r.getInt("id"),
                            r.getString("nome"),
                            r.getString("descricao"),
                            r.getBoolean("global")
                                    ? AbrangenciaModalidade.GLOBAL
                                    : AbrangenciaModalidade.ARENA);
    private static final String FILTRO_NOME =
            """
             AND position(catalogo.juppi_normalizar_busca(?) in catalogo.juppi_normalizar_busca(e.nome))>0
             ORDER BY catalogo.juppi_normalizar_busca(e.nome),e.id LIMIT ? OFFSET ?
            """;

    public JdbcRepositorioModalidades(JdbcTemplate banco) {
        this.banco = banco;
    }

    @Override
    public boolean administradorAtivo(UUID usuario) {
        return Boolean.TRUE.equals(
                banco.queryForObject(
                        """
                        SELECT EXISTS(SELECT 1 FROM identidade.usuarios u
                        JOIN identidade.usuarios_papeis p ON p.usuario_id=u.id
                        WHERE u.id=? AND u.ativo AND u.excluido_em IS NULL AND p.papel='ADMINISTRADOR')
                        """,
                        Boolean.class,
                        usuario));
    }

    @Override
    public void bloquearNome(String nome) {
        banco.queryForObject(
                "SELECT"
                    + " pg_advisory_xact_lock(hashtextextended('juppi-modalidade:'||catalogo.juppi_normalizar_busca(?),0))",
                Object.class,
                nome);
    }

    @Override
    public Optional<Modalidade> buscarPorNome(String nome) {
        return banco
                .query(
                        """
                        SELECT id,nome,descricao,global FROM catalogo.esportes
                        WHERE catalogo.juppi_normalizar_busca(nome)=catalogo.juppi_normalizar_busca(?)
                        """,
                        MAPEADOR,
                        nome)
                .stream()
                .findFirst();
    }

    @Override
    public Modalidade criar(
            DadosModalidade dados, UUID usuario, AbrangenciaModalidade abrangencia) {
        return banco.queryForObject(
                """
                INSERT INTO catalogo.esportes(nome,descricao,global,criado_por_usuario_id)
                VALUES(?,?,?,?) RETURNING id,nome,descricao,global
                """,
                MAPEADOR,
                dados.nome(),
                dados.descricao(),
                abrangencia == AbrangenciaModalidade.GLOBAL,
                usuario);
    }

    @Override
    public Modalidade tornarGlobal(int modalidade, String descricao) {
        return banco.queryForObject(
                """
                UPDATE catalogo.esportes SET global=true,descricao=? WHERE id=?
                RETURNING id,nome,descricao,global
                """,
                MAPEADOR,
                descricao,
                modalidade);
    }

    @Override
    public boolean vincularArena(UUID arena, int modalidade, String descricao, UUID usuario) {
        return banco.update(
                        """
                        INSERT INTO catalogo.esportes_arenas(arena_id,esporte_id,descricao,criado_por_usuario_id)
                        VALUES(?,?,?,?) ON CONFLICT(arena_id,esporte_id) DO NOTHING
                        """,
                        arena,
                        modalidade,
                        descricao,
                        usuario)
                == 1;
    }

    private static final String CONSULTA_ARENA =
            """
            SELECT e.id,e.nome,CASE WHEN e.global THEN e.descricao ELSE ea.descricao END AS descricao,e.global
            FROM catalogo.esportes e
            LEFT JOIN catalogo.esportes_arenas ea ON ea.esporte_id=e.id AND ea.arena_id=?
            WHERE (e.global OR ea.arena_id IS NOT NULL)
            """;

    @Override
    public Optional<Modalidade> buscarNaArena(UUID arena, int modalidade) {
        return banco.query(CONSULTA_ARENA + " AND e.id=?", MAPEADOR, arena, modalidade).stream()
                .findFirst();
    }

    @Override
    public List<Modalidade> listarDaArena(UUID arena, String nome, Paginacao pagina) {
        return banco.query(
                CONSULTA_ARENA + FILTRO_NOME,
                MAPEADOR,
                arena,
                nome,
                Paginacao.TAMANHO,
                pagina.deslocamento());
    }

    @Override
    public List<Modalidade> listarPublicas(String nome, Paginacao pagina) {
        String consulta =
                """
                SELECT e.id,e.nome,CASE WHEN e.global THEN e.descricao ELSE NULL END AS descricao,e.global
                FROM catalogo.esportes e WHERE
                """
                        + VisibilidadeModalidadeSql.PUBLICA;
        return banco.query(
                consulta + FILTRO_NOME, MAPEADOR, nome, Paginacao.TAMANHO, pagina.deslocamento());
    }

    @Override
    public List<Modalidade> listarTodas(String nome, Paginacao pagina) {
        return banco.query(
                "SELECT e.id,e.nome,e.descricao,e.global FROM catalogo.esportes e WHERE true"
                        + FILTRO_NOME,
                MAPEADOR,
                nome,
                Paginacao.TAMANHO,
                pagina.deslocamento());
    }
}
