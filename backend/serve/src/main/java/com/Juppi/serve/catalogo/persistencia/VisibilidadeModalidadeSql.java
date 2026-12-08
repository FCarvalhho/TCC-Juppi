package com.Juppi.serve.catalogo.persistencia;

/** Predicado compartilhado por consultas públicas e preferências de atletas; alias externo e. */
final class VisibilidadeModalidadeSql {
    private VisibilidadeModalidadeSql() {}

    static final String PUBLICA =
            """
            (e.global OR EXISTS (
                SELECT 1 FROM catalogo.esportes_quadra eq
                JOIN catalogo.quadras q ON q.id=eq.quadra_id
                JOIN catalogo.arenas a ON a.id=q.arena_id
                JOIN identidade.proprietarios p ON p.id=a.proprietario_id
                JOIN identidade.usuarios u ON u.id=p.id
                WHERE eq.esporte_id=e.id AND eq.ativa AND q.ativa AND q.excluido_em IS NULL
                AND a.ativa AND a.excluido_em IS NULL AND a.situacao_publicacao='PUBLICADA'
                AND p.situacao_validacao='APROVADA' AND p.excluido_em IS NULL AND u.ativo AND u.excluido_em IS NULL
                AND EXISTS(SELECT 1 FROM catalogo.esportes_arenas ea WHERE ea.esporte_id=e.id AND ea.arena_id=a.id)
            ))
            """;
}
