package com.Juppi.serve.catalogo.persistencia;

import com.Juppi.serve.catalogo.dominio.CobrancaEspaco;
import com.Juppi.serve.catalogo.dominio.ContextoQuadra;
import com.Juppi.serve.catalogo.dominio.DadosQuadra;
import com.Juppi.serve.catalogo.dominio.Esporte;
import com.Juppi.serve.catalogo.dominio.Quadra;
import com.Juppi.serve.catalogo.dominio.QuadraGerenciada;
import com.Juppi.serve.catalogo.dominio.RepositorioQuadras;
import com.Juppi.serve.catalogo.dominio.UnidadeCobranca;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.ZoneId;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public class JdbcRepositorioQuadras implements RepositorioQuadras {
    private final JdbcTemplate jdbc;

    public JdbcRepositorioQuadras(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    private static final String CONTEXTO =
            """
            SELECT q.id,q.arena_id,a.proprietario_id,q.preco_base_hora,a.fuso_horario,
            q.unidade_cobranca,COALESCE(q.preco_base_hora,q.preco_sessao) AS preco_unitario,q.duracao_sessao_minutos,
            (q.ativa AND a.ativa AND a.situacao_publicacao='PUBLICADA' AND EXISTS(
                SELECT 1 FROM identidade.proprietarios p JOIN identidade.usuarios u ON u.id=p.id
                WHERE p.id=a.proprietario_id AND p.situacao_validacao='APROVADA' AND p.excluido_em IS NULL
                AND u.ativo AND u.excluido_em IS NULL)) AS disponivel
            FROM catalogo.quadras q JOIN catalogo.arenas a ON a.id=q.arena_id
            WHERE q.excluido_em IS NULL AND a.excluido_em IS NULL AND q.id=?
            """;
    private static final RowMapper<ContextoQuadra> MAPEADOR_CONTEXTO =
            (rs, n) ->
                    new ContextoQuadra(
                            rs.getObject("id", UUID.class),
                            rs.getObject("arena_id", UUID.class),
                            rs.getObject("proprietario_id", UUID.class),
                            rs.getBigDecimal("preco_base_hora"),
                            ZoneId.of(rs.getString("fuso_horario")),
                            rs.getBoolean("disponivel"),
                            cobranca(rs));
    private static final String CONSULTA =
            """
            SELECT q.id,q.arena_id,q.nome,q.descricao,q.tipo_piso,q.coberta,q.preco_base_hora,eq.esporte_id,e.nome AS esporte,
            q.iluminada,q.unidade_cobranca,COALESCE(q.preco_base_hora,q.preco_sessao) AS preco_unitario,q.duracao_sessao_minutos,
            CASE WHEN q.foto_conteudo IS NULL THEN 0 ELSE q.foto_versao END AS versao_foto
            FROM catalogo.quadras q JOIN catalogo.esportes_quadra eq ON eq.quadra_id=q.id
            JOIN catalogo.esportes e ON e.id=eq.esporte_id WHERE q.excluido_em IS NULL AND q.ativa AND eq.ativa
            """;
    private static final RowMapper<Quadra> MAPEADOR =
            (rs, n) ->
                    new Quadra(
                            rs.getObject("id", UUID.class),
                            rs.getObject("arena_id", UUID.class),
                            rs.getString("nome"),
                            rs.getString("descricao"),
                            rs.getString("tipo_piso"),
                            rs.getBoolean("coberta"),
                            rs.getBigDecimal("preco_base_hora"),
                            rs.getInt("esporte_id"),
                            rs.getString("esporte"),
                            rs.getBoolean("iluminada"),
                            cobranca(rs),
                            rs.getLong("versao_foto"));

    private static CobrancaEspaco cobranca(ResultSet r) throws SQLException {
        return new CobrancaEspaco(
                UnidadeCobranca.valueOf(r.getString("unidade_cobranca")),
                r.getBigDecimal("preco_unitario"),
                (Integer) r.getObject("duracao_sessao_minutos"));
    }

    @Override
    public Optional<ContextoQuadra> buscarContexto(UUID id) {
        return jdbc.query(CONTEXTO, MAPEADOR_CONTEXTO, id).stream().findFirst();
    }

    @Override
    public Optional<ContextoQuadra> bloquear(UUID id) {
        var contexto = buscarContexto(id);
        if (contexto.isEmpty()) return Optional.empty();
        jdbc.queryForObject(
                "SELECT catalogo.juppi_bloquear_arena(?,false)",
                Object.class,
                contexto.get().arenaId());
        return jdbc.query(CONTEXTO + " FOR UPDATE OF q", MAPEADOR_CONTEXTO, id).stream()
                .findFirst();
    }

    @Override
    public List<Quadra> listar(UUID arena) {
        return jdbc.query(CONSULTA + " AND q.arena_id=? ORDER BY q.nome,e.nome", MAPEADOR, arena);
    }

    @Override
    public Optional<Quadra> buscar(UUID id, int esporte) {
        return jdbc
                .query(CONSULTA + " AND q.id=? AND eq.esporte_id=?", MAPEADOR, id, esporte)
                .stream()
                .findFirst();
    }

    @Override
    public List<Esporte> esportes() {
        return jdbc.query(
                "SELECT id,nome FROM catalogo.esportes WHERE global ORDER BY nome",
                (rs, n) -> new Esporte(rs.getInt("id"), rs.getString("nome")));
    }

    @Override
    public boolean esporteExiste(int esporte) {
        return Boolean.TRUE.equals(
                jdbc.queryForObject(
                        "SELECT EXISTS(SELECT 1 FROM catalogo.esportes WHERE id=?)",
                        Boolean.class,
                        esporte));
    }

    @Override
    public boolean modalidadePermitidaNaArena(UUID arena, int esporte) {
        return Boolean.TRUE.equals(
                jdbc.queryForObject(
                        """
                        SELECT EXISTS(SELECT 1 FROM catalogo.esportes e WHERE e.id=?
                        AND (e.global OR EXISTS(SELECT 1 FROM catalogo.esportes_arenas ea
                        WHERE ea.esporte_id=e.id AND ea.arena_id=?)))
                        """,
                        Boolean.class,
                        esporte,
                        arena));
    }

    @Override
    public boolean modalidadeDisponivel(UUID quadra, int esporte) {
        return Boolean.TRUE.equals(
                jdbc.queryForObject(
                        "SELECT EXISTS(SELECT 1 FROM catalogo.esportes_quadra WHERE quadra_id=? AND"
                                + " esporte_id=? AND ativa)",
                        Boolean.class,
                        quadra,
                        esporte));
    }

    @Override
    public boolean haQuadraPublicavel(UUID arena) {
        return Boolean.TRUE.equals(
                jdbc.queryForObject(
                        """
                        SELECT EXISTS(SELECT 1 FROM catalogo.quadras q JOIN catalogo.esportes_quadra eq ON eq.quadra_id=q.id
                        JOIN catalogo.horarios_quadra h ON h.quadra_id=q.id WHERE q.arena_id=? AND q.ativa
                        AND q.excluido_em IS NULL AND eq.ativa AND h.excluido_em IS NULL)
                        """,
                        Boolean.class,
                        arena));
    }

    @Override
    public UUID criar(UUID arena, DadosQuadra d) {
        UUID id =
                jdbc.queryForObject(
                        """
                        INSERT INTO catalogo.quadras(arena_id,nome,descricao,tipo_piso,coberta,preco_base_hora,iluminada,unidade_cobranca,preco_sessao,duracao_sessao_minutos) VALUES(?,?,?,?,?,?,?,?,?,?) RETURNING id
                        """,
                        UUID.class,
                        arena,
                        d.nome().trim(),
                        d.descricao(),
                        d.tipoPiso(),
                        d.coberta(),
                        d.precoHora(),
                        d.iluminada(),
                        d.cobranca().unidade().name(),
                        d.cobranca().unidade() == UnidadeCobranca.POR_SESSAO
                                ? d.cobranca().precoUnitario()
                                : null,
                        d.cobranca().duracaoSessaoMinutos());
        substituirModalidades(id, d.esporteIds());
        return id;
    }

    @Override
    public void atualizar(UUID id, DadosQuadra d) {
        substituirModalidades(id, d.esporteIds());
        jdbc.update(
                "UPDATE catalogo.quadras SET"
                    + " nome=?,descricao=?,tipo_piso=?,coberta=?,preco_base_hora=?,iluminada=?,unidade_cobranca=?,preco_sessao=?,duracao_sessao_minutos=?"
                    + " WHERE id=?",
                d.nome().trim(),
                d.descricao(),
                d.tipoPiso(),
                d.coberta(),
                d.precoHora(),
                d.iluminada(),
                d.cobranca().unidade().name(),
                d.cobranca().unidade() == UnidadeCobranca.POR_SESSAO
                        ? d.cobranca().precoUnitario()
                        : null,
                d.cobranca().duracaoSessaoMinutos(),
                id);
    }

    private void vincularModalidade(UUID id, int esporte) {
        jdbc.update(
                "INSERT INTO catalogo.esportes_quadra(quadra_id,esporte_id) VALUES(?,?) ON CONFLICT"
                        + " (quadra_id,esporte_id) DO UPDATE SET ativa=true",
                id,
                esporte);
    }

    private void substituirModalidades(UUID quadra, List<Integer> modalidades) {
        for (Integer modalidade : modalidades) vincularModalidade(quadra, modalidade);
        String identificadores =
                modalidades.stream()
                        .map(String::valueOf)
                        .collect(java.util.stream.Collectors.joining(",", "{", "}"));
        jdbc.update(
                "UPDATE catalogo.esportes_quadra SET ativa=false WHERE quadra_id=? AND ativa AND"
                        + " NOT(esporte_id=ANY(?::int[]))",
                quadra,
                identificadores);
    }

    private static final String CONSULTA_GESTAO =
            """
            SELECT q.id,q.arena_id,q.nome,q.descricao,q.tipo_piso,q.coberta,q.preco_base_hora,q.ativa,
              q.iluminada,q.unidade_cobranca,COALESCE(q.preco_base_hora,q.preco_sessao) AS preco_unitario,q.duracao_sessao_minutos,
              CASE WHEN q.foto_conteudo IS NULL THEN 0 ELSE q.foto_versao END AS versao_foto,
              COALESCE(array_agg(e.id ORDER BY e.id) FILTER(WHERE e.id IS NOT NULL),ARRAY[]::int[]) AS modalidades_ids,
              COALESCE(array_agg(e.nome::text ORDER BY e.id) FILTER(WHERE e.id IS NOT NULL),ARRAY[]::text[]) AS modalidades_nomes
            FROM catalogo.quadras q JOIN catalogo.arenas a ON a.id=q.arena_id
            LEFT JOIN catalogo.esportes_quadra eq ON eq.quadra_id=q.id AND eq.ativa
            LEFT JOIN catalogo.esportes e ON e.id=eq.esporte_id
            WHERE q.excluido_em IS NULL AND a.excluido_em IS NULL
            """;
    private static final RowMapper<QuadraGerenciada> MAPEADOR_GESTAO =
            (registro, linha) -> {
                var ids = registro.getArray("modalidades_ids");
                var nomes = registro.getArray("modalidades_nomes");
                try {
                    var identificadores = (Object[]) ids.getArray();
                    var descricoes = (Object[]) nomes.getArray();
                    var modalidades = new java.util.ArrayList<Esporte>();
                    for (int indice = 0; indice < identificadores.length; indice++)
                        modalidades.add(
                                new Esporte(
                                        ((Number) identificadores[indice]).intValue(),
                                        (String) descricoes[indice]));
                    return new QuadraGerenciada(
                            registro.getObject("id", UUID.class),
                            registro.getObject("arena_id", UUID.class),
                            registro.getString("nome"),
                            registro.getString("descricao"),
                            registro.getString("tipo_piso"),
                            registro.getBoolean("coberta"),
                            registro.getBigDecimal("preco_base_hora"),
                            registro.getBoolean("ativa"),
                            modalidades,
                            registro.getBoolean("iluminada"),
                            cobranca(registro),
                            registro.getLong("versao_foto"));
                } finally {
                    ids.free();
                    nomes.free();
                }
            };

    @Override
    public Optional<QuadraGerenciada> buscarGestao(UUID quadra) {
        return jdbc
                .query(CONSULTA_GESTAO + " AND q.id=? GROUP BY q.id", MAPEADOR_GESTAO, quadra)
                .stream()
                .findFirst();
    }

    @Override
    public List<QuadraGerenciada> listarGestao(UUID arena) {
        return jdbc.query(
                CONSULTA_GESTAO + " AND q.arena_id=? GROUP BY q.id ORDER BY q.nome,q.id",
                MAPEADOR_GESTAO,
                arena);
    }

    @Override
    public void alterarAtividade(UUID quadra, boolean ativa) {
        jdbc.update(
                "UPDATE catalogo.quadras SET ativa=? WHERE id=? AND excluido_em IS NULL",
                ativa,
                quadra);
    }

    @Override
    public void excluir(UUID quadra) {
        jdbc.update(
                "UPDATE catalogo.quadras SET ativa=false,excluido_em=clock_timestamp() WHERE id=?"
                        + " AND excluido_em IS NULL",
                quadra);
    }
}
