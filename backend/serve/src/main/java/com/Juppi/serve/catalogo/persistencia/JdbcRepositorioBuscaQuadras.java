package com.Juppi.serve.catalogo.persistencia;

import com.Juppi.serve.catalogo.dominio.CobrancaEspaco;
import com.Juppi.serve.catalogo.dominio.FiltroBuscaQuadras;
import com.Juppi.serve.catalogo.dominio.QuadraDisponivel;
import com.Juppi.serve.catalogo.dominio.RepositorioBuscaQuadras;
import com.Juppi.serve.catalogo.dominio.UnidadeCobranca;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.sql.Types;
import java.util.List;
import java.util.UUID;

@Repository
public class JdbcRepositorioBuscaQuadras implements RepositorioBuscaQuadras {
    private final JdbcTemplate jdbc;

    public JdbcRepositorioBuscaQuadras(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public List<QuadraDisponivel> buscar(FiltroBuscaQuadras f) {
        return jdbc.query(
                """
                SELECT b.*,q.preco_base_hora,q.iluminada,q.unidade_cobranca,q.duracao_sessao_minutos,
                CASE WHEN q.foto_conteudo IS NULL THEN 0 ELSE q.foto_versao END AS versao_foto,
                CASE WHEN a.foto_conteudo IS NULL THEN 0 ELSE a.foto_versao END AS versao_foto_arena
                FROM catalogo.juppi_buscar_espacos_disponiveis(?,?,?,?,?,?,?,?,?,?) b
                JOIN catalogo.quadras q ON q.id=b.quadra_id
                JOIN catalogo.arenas a ON a.id=q.arena_id
                WHERE EXISTS(SELECT 1 FROM catalogo.esportes_quadra eq JOIN catalogo.esportes e ON e.id=eq.esporte_id
                  WHERE eq.quadra_id=q.id AND eq.ativa
                  AND (e.global OR EXISTS(SELECT 1 FROM catalogo.esportes_arenas ea WHERE ea.esporte_id=e.id AND ea.arena_id=q.arena_id))
                  AND (?::int IS NULL OR eq.esporte_id=?)
                  AND (?::varchar IS NULL OR position(catalogo.juppi_normalizar_busca(?) in catalogo.juppi_normalizar_busca(e.nome))>0))
                """,
                ps -> {
                    ps.setBigDecimal(1, f.latitude());
                    ps.setBigDecimal(2, f.longitude());
                    ps.setObject(3, f.inicio());
                    ps.setObject(4, f.fim());
                    if (f.esporteId() == null) ps.setNull(5, Types.INTEGER);
                    else ps.setInt(5, f.esporteId());
                    ps.setBigDecimal(6, f.raioKm());
                    if (f.precoMin() == null) ps.setNull(7, Types.NUMERIC);
                    else ps.setBigDecimal(7, f.precoMin());
                    if (f.precoMax() == null) ps.setNull(8, Types.NUMERIC);
                    else ps.setBigDecimal(8, f.precoMax());
                    if (f.bairro() == null || f.bairro().isBlank()) ps.setNull(9, Types.VARCHAR);
                    else ps.setString(9, f.bairro().trim());
                    var unidade = f.unidadeCobranca();
                    if (unidade == null && (f.precoMin() != null || f.precoMax() != null))
                        unidade = UnidadeCobranca.POR_HORA;
                    if (unidade == null) ps.setNull(10, Types.VARCHAR);
                    else ps.setString(10, unidade.name());
                    ps.setObject(11, f.esporteId(), Types.INTEGER);
                    ps.setObject(12, f.esporteId(), Types.INTEGER);
                    String modalidade =
                            f.modalidade() == null || f.modalidade().isBlank()
                                    ? null
                                    : f.modalidade().strip();
                    ps.setString(13, modalidade);
                    ps.setString(14, modalidade);
                },
                (rs, n) ->
                        new QuadraDisponivel(
                                rs.getObject("quadra_id", UUID.class),
                                rs.getObject("arena_id", UUID.class),
                                rs.getString("nome_arena"),
                                rs.getString("nome_quadra"),
                                rs.getBigDecimal("distancia_km"),
                                rs.getBigDecimal("preco_base_hora"),
                                rs.getBoolean("iluminada"),
                                new CobrancaEspaco(
                                        UnidadeCobranca.valueOf(rs.getString("unidade_cobranca")),
                                        rs.getBigDecimal("preco_unitario"),
                                        (Integer) rs.getObject("duracao_sessao_minutos")),
                                rs.getLong("versao_foto"),
                                rs.getLong("versao_foto_arena")));
    }
}
