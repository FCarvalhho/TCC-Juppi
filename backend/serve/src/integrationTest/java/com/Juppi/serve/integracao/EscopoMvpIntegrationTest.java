package com.Juppi.serve.integracao;

import static org.junit.jupiter.api.Assertions.*;

import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.Test;

import java.util.*;

class EscopoMvpIntegrationTest {
    @Test
    void esquemaFinalContemSomenteTabelasDoMvpSemPreparacoesDeChatTorneioOuRateio()
            throws Exception {
        String url = BancoTeste.url("JUPPI_TEST_JDBC_URL", "juppi_test_");
        Flyway.configure()
                .dataSource(url, BancoTeste.usuario(), BancoTeste.senha())
                .load()
                .migrate();
        var esperado =
                Set.of(
                        "identidade.usuarios",
                        "identidade.usuarios_papeis",
                        "identidade.credenciais_usuarios",
                        "identidade.sessoes_usuarios",
                        "identidade.tokens_recuperacao_senha",
                        "identidade.eventos_autenticacao",
                        "identidade.atletas",
                        "identidade.atletas_esportes",
                        "identidade.proprietarios",
                        "identidade.eventos_perfil",
                        "identidade.falhas_envio_recuperacao",
                        "catalogo.esportes",
                        "catalogo.esportes_arenas",
                        "catalogo.eventos_modalidade",
                        "catalogo.arenas",
                        "catalogo.quadras",
                        "catalogo.esportes_quadra",
                        "catalogo.horarios_quadra",
                        "catalogo.configuracoes_reserva",
                        "catalogo.historico_configuracoes_reserva",
                        "catalogo.eventos_catalogo",
                        "reservas.reservas",
                        "reservas.ocupacoes_quadra",
                        "reservas.recebimentos_presenciais",
                        "reservas.eventos_reserva",
                        "reservas.cancelamentos_arena",
                        "reservas.beneficios",
                        "financeiro.checkouts_reserva",
                        "financeiro.recebimentos_online",
                        "financeiro.eventos_asaas",
                        "financeiro.eventos_pagamento",
                        "avaliacoes.avaliacoes");
        try (var conexao = BancoTeste.conectar(url);
                var comando = conexao.createStatement()) {
            var encontradas = new HashSet<String>();
            try (var r =
                    comando.executeQuery(
                            "SELECT schemaname||'.'||tablename FROM pg_tables WHERE schemaname NOT"
                                    + " LIKE 'pg_%' AND schemaname<>'information_schema' AND"
                                    + " NOT(schemaname='public' AND"
                                    + " tablename='flyway_schema_history')")) {
                while (r.next()) encontradas.add(r.getString(1));
            }
            assertEquals(esperado, encontradas);
            try (var r =
                    comando.executeQuery(
                            "SELECT count(*) FROM information_schema.columns WHERE table_schema IN"
                                + " ('identidade','catalogo','reservas','financeiro') AND"
                                + " column_name IN"
                                + " ('posicao_principal','nivel','posicao_preferida','capacidade_maxima','identificador_repasse_gateway','percentual_regra_deposito','percentual_deposito_contratado')")) {
                r.next();
                assertEquals(0, r.getInt(1));
            }
            try (var r =
                    comando.executeQuery(
                            "SELECT count(*) FROM pg_proc p JOIN pg_namespace n ON"
                                + " n.oid=p.pronamespace WHERE n.nspname IN"
                                + " ('identidade','catalogo','reservas','financeiro','avaliacoes')"
                                + " AND CASE WHEN p.prokind IN ('f','p') THEN"
                                + " pg_get_functiondef(p.oid) ~"
                                + " '(rateios_pagamento|financeiro[.]pagamentos|financeiro[.]transacoes_pagamento|financeiro[.]reembolsos|participantes_reserva|percentual_regra_deposito)'"
                                + " ELSE false END")) {
                r.next();
                assertEquals(
                        0,
                        r.getInt(1),
                        "Funções ativas não podem depender das estruturas retiradas.");
            }
        }
    }
}
