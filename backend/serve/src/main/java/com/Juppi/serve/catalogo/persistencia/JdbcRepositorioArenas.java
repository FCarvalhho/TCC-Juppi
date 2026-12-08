package com.Juppi.serve.catalogo.persistencia;

import com.Juppi.serve.catalogo.dominio.Arena;
import com.Juppi.serve.catalogo.dominio.DadosArena;
import com.Juppi.serve.catalogo.dominio.RepositorioArenas;
import com.Juppi.serve.catalogo.dominio.SituacaoPublicacao;
import com.Juppi.serve.comum.dominio.Paginacao;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

import java.sql.Timestamp;
import java.time.Instant;
import java.time.ZoneId;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.UUID;

@Repository
public class JdbcRepositorioArenas implements RepositorioArenas {
    private final JdbcTemplate jdbc;

    public JdbcRepositorioArenas(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    private static final String CONSULTA =
            """
            SELECT a.id,a.nome,a.descricao,a.endereco,a.bairro,a.cidade,a.estado,a.latitude,a.longitude,
            a.fuso_horario,a.telefone_contato,a.situacao_publicacao::text,a.proprietario_id,a.ativa,
            CASE WHEN a.foto_conteudo IS NULL THEN 0 ELSE a.foto_versao END AS versao_foto
            FROM catalogo.arenas a WHERE a.excluido_em IS NULL
            """;
    private static final RowMapper<Arena> MAPEADOR =
            (rs, numero) ->
                    new Arena(
                            rs.getObject("id", UUID.class),
                            rs.getString("nome"),
                            rs.getString("descricao"),
                            rs.getString("endereco"),
                            rs.getString("bairro"),
                            rs.getString("cidade"),
                            rs.getString("estado"),
                            rs.getBigDecimal("latitude"),
                            rs.getBigDecimal("longitude"),
                            rs.getString("fuso_horario"),
                            rs.getString("telefone_contato"),
                            SituacaoPublicacao.valueOf(rs.getString("situacao_publicacao")),
                            rs.getObject("proprietario_id", UUID.class),
                            rs.getBoolean("ativa"),
                            rs.getLong("versao_foto"));

    @Override
    public Optional<Arena> buscar(UUID id) {
        return jdbc.query(CONSULTA + " AND a.id=?", MAPEADOR, id).stream().findFirst();
    }

    @Override
    public Optional<Arena> bloquear(UUID id) {
        if (buscar(id).isEmpty()) return Optional.empty();
        jdbc.queryForObject("SELECT catalogo.juppi_bloquear_arena(?,true)", Object.class, id);
        return jdbc
                .query(
                        CONSULTA
                                + " AND a.id=? AND EXISTS(SELECT 1 FROM identidade.proprietarios p"
                                + " JOIN identidade.usuarios u ON u.id=p.id WHERE"
                                + " p.id=a.proprietario_id AND p.excluido_em IS NULL AND u.ativo"
                                + " AND u.excluido_em IS NULL) FOR UPDATE OF a",
                        MAPEADOR,
                        id)
                .stream()
                .findFirst();
    }

    @Override
    public List<Arena> listarPublicadas(String nome, String cidade, Paginacao pagina) {
        return jdbc.query(
                CONSULTA
                        + """
                        AND a.situacao_publicacao='PUBLICADA' AND a.ativa
                        AND position(catalogo.juppi_normalizar_busca(?) in catalogo.juppi_normalizar_busca(a.nome))>0
                        AND position(catalogo.juppi_normalizar_busca(?) in catalogo.juppi_normalizar_busca(a.cidade))>0
                        ORDER BY a.nome,a.id LIMIT ? OFFSET ?
                        """,
                MAPEADOR,
                nome,
                cidade,
                Paginacao.TAMANHO,
                pagina.deslocamento());
    }

    @Override
    public List<Arena> buscarPublicadas(String termo, String cidade, Paginacao pagina) {
        return jdbc.query(
                CONSULTA
                        + """
                        AND a.ativa AND a.situacao_publicacao='PUBLICADA'
                        AND EXISTS(SELECT 1 FROM identidade.proprietarios p JOIN identidade.usuarios u ON u.id=p.id
                          WHERE p.id=a.proprietario_id AND p.situacao_validacao='APROVADA' AND p.excluido_em IS NULL
                          AND u.ativo AND u.excluido_em IS NULL)
                        AND position(catalogo.juppi_normalizar_busca(?) in catalogo.juppi_normalizar_busca(a.cidade))>0
                        AND EXISTS(SELECT 1 FROM catalogo.quadras q
                          JOIN catalogo.esportes_quadra eq ON eq.quadra_id=q.id AND eq.ativa
                          JOIN catalogo.esportes e ON e.id=eq.esporte_id
                          WHERE q.arena_id=a.id AND q.ativa AND q.excluido_em IS NULL
                          AND (e.global OR EXISTS(SELECT 1 FROM catalogo.esportes_arenas ea WHERE ea.arena_id=a.id AND ea.esporte_id=e.id))
                          AND (position(catalogo.juppi_normalizar_busca(?) in catalogo.juppi_normalizar_busca(a.nome))>0
                            OR position(catalogo.juppi_normalizar_busca(?) in catalogo.juppi_normalizar_busca(e.nome))>0))
                        ORDER BY CASE WHEN catalogo.juppi_normalizar_busca(a.nome)=catalogo.juppi_normalizar_busca(?) THEN 0 ELSE 1 END,
                          catalogo.juppi_normalizar_busca(a.nome),a.id LIMIT ? OFFSET ?
                        """,
                MAPEADOR,
                cidade,
                termo,
                termo,
                termo,
                Paginacao.TAMANHO,
                pagina.deslocamento());
    }

    @Override
    public List<Arena> listarDoProprietario(UUID proprietario) {
        return jdbc.query(
                CONSULTA + " AND a.proprietario_id=? ORDER BY a.nome,a.id", MAPEADOR, proprietario);
    }

    @Override
    public List<Arena> listarAdministrativas(Paginacao pagina) {
        return jdbc.query(
                CONSULTA + " ORDER BY a.criado_em,a.id LIMIT ? OFFSET ?",
                MAPEADOR,
                Paginacao.TAMANHO,
                pagina.deslocamento());
    }

    @Override
    public UUID criar(UUID proprietario, DadosArena d, ZoneId fuso) {
        return jdbc.queryForObject(
                """
                INSERT INTO catalogo.arenas(proprietario_id,nome,descricao,endereco,bairro,cidade,estado,latitude,longitude,
                fuso_horario,telefone_contato,situacao_publicacao) VALUES(?,?,?,?,?,?,?,?,?,?,?,'EM_ANALISE') RETURNING id
                """,
                UUID.class,
                proprietario,
                d.nome().trim(),
                d.descricao(),
                d.endereco().trim(),
                d.bairro(),
                d.cidade().trim(),
                d.estado().toUpperCase(Locale.ROOT),
                d.latitude(),
                d.longitude(),
                fuso.getId(),
                d.telefoneContato());
    }

    @Override
    public void atualizar(UUID id, DadosArena d, ZoneId fuso, boolean novaAprovacao) {
        jdbc.update(
                """
                UPDATE catalogo.arenas SET nome=?,descricao=?,endereco=?,bairro=?,cidade=?,estado=?,latitude=?,longitude=?,
                fuso_horario=?,telefone_contato=?,
                situacao_publicacao=CASE WHEN ? THEN 'EM_ANALISE'::catalogo.situacao_publicacao ELSE situacao_publicacao END,
                publicada_por_usuario_id=CASE WHEN ? THEN NULL ELSE publicada_por_usuario_id END,
                publicada_em=CASE WHEN ? THEN NULL ELSE publicada_em END WHERE id=? AND excluido_em IS NULL
                """,
                d.nome().trim(),
                d.descricao(),
                d.endereco().trim(),
                d.bairro(),
                d.cidade().trim(),
                d.estado().toUpperCase(Locale.ROOT),
                d.latitude(),
                d.longitude(),
                fuso.getId(),
                d.telefoneContato(),
                novaAprovacao,
                novaAprovacao,
                novaAprovacao,
                id);
    }

    @Override
    public void decidir(
            UUID id, SituacaoPublicacao situacao, UUID administrador, Instant instante) {
        jdbc.update(
                """
                UPDATE catalogo.arenas SET situacao_publicacao=?::catalogo.situacao_publicacao,
                publicada_por_usuario_id=?,publicada_em=? WHERE id=?
                """,
                situacao.name(),
                administrador,
                instante == null ? null : Timestamp.from(instante),
                id);
    }

    @Override
    public void alterarAtividade(UUID arena, boolean ativa) {
        jdbc.update(
                "UPDATE catalogo.arenas SET ativa=? WHERE id=? AND excluido_em IS NULL",
                ativa,
                arena);
    }

    @Override
    public void excluir(UUID arena) {
        jdbc.update(
                "UPDATE catalogo.arenas SET ativa=false,excluido_em=clock_timestamp() WHERE id=?"
                        + " AND excluido_em IS NULL",
                arena);
    }
}
