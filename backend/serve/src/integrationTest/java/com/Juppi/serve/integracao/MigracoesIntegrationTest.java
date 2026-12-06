package com.Juppi.serve.integracao;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.Test;

import java.sql.Connection;
import java.sql.SQLException;

class MigracoesIntegrationTest {
    private String valor(Connection conexao, String sql) throws SQLException {
        try (var comando = conexao.createStatement();
                var resultado = comando.executeQuery(sql)) {
            resultado.next();
            return resultado.getString(1);
        }
    }

    @Test
    void atualizaBancoLegadoSemAlterarUsuariosSessoesOuReservas() throws Exception {
        String url = BancoTeste.url("JUPPI_TEST_UPGRADE_JDBC_URL", "juppi_test_upgrade_");
        try (var conexao = BancoTeste.conectar(url)) {
            assertEquals(
                    "0",
                    valor(
                            conexao,
                            "SELECT count(*) FROM pg_tables WHERE schemaname NOT IN"
                                    + " ('pg_catalog','information_schema')"),
                    "Use um banco de upgrade vazio; nenhum dado é apagado por este teste.");
        }
        Flyway.configure()
                .dataSource(url, BancoTeste.usuario(), BancoTeste.senha())
                .target("1")
                .load()
                .migrate();
        try (var conexao = BancoTeste.conectar(url);
                var comando = conexao.createStatement()) {
            comando.execute(
"""
                DO $$
DECLARE administrador uuid; titular uuid; atleta uuid; arena uuid; quadra uuid; esporte int;
BEGIN
 INSERT INTO identidade.usuarios(email) VALUES('admin-legado@juppi.invalid') RETURNING id INTO administrador;
 INSERT INTO identidade.usuarios_papeis(usuario_id,papel) VALUES(administrador,'ADMINISTRADOR');
 INSERT INTO identidade.usuarios(email) VALUES('titular-legado@juppi.invalid') RETURNING id INTO titular;
 INSERT INTO identidade.usuarios_papeis(usuario_id,papel) VALUES(titular,'PROPRIETARIO');
 INSERT INTO identidade.proprietarios(id,razao_social,tipo_documento,numero_documento,situacao_validacao,validado_por_usuario_id)
 VALUES(titular,'Legado','CPF','00000000001','APROVADA',administrador);
 INSERT INTO identidade.usuarios(email) VALUES('atleta-legado@juppi.invalid') RETURNING id INTO atleta;
 INSERT INTO identidade.usuarios_papeis(usuario_id,papel) VALUES(atleta,'ATLETA');
 INSERT INTO identidade.atletas(id,nome_completo,cpf,data_nascimento) VALUES(atleta,'Atleta legado','00000000002','2000-01-01');
 INSERT INTO identidade.sessoes_usuarios(usuario_id,token_hash,expira_em) VALUES(atleta,repeat('a',64),now()+interval '7 days');
 INSERT INTO catalogo.esportes(nome) VALUES('Modalidade legado') RETURNING id INTO esporte;
 INSERT INTO catalogo.arenas(proprietario_id,nome,endereco,cidade,estado,latitude,longitude,situacao_publicacao,publicada_por_usuario_id)
 VALUES(titular,'Arena legado','Endereço legado','Goiânia','GO',-16.68,-49.25,'PUBLICADA',administrador) RETURNING id INTO arena;
 INSERT INTO catalogo.quadras(arena_id,nome,preco_base_hora) VALUES(arena,'Quadra legado',90) RETURNING id INTO quadra;
 INSERT INTO catalogo.esportes_quadra VALUES(quadra,esporte,now());
 INSERT INTO catalogo.horarios_quadra(quadra_id,dia_da_semana,hora_inicio,hora_fim)
 SELECT quadra,dia,'08:00','22:00' FROM generate_series(0,6) dia;
 INSERT INTO reservas.reservas(quadra_id,atleta_id,esporte_id,inicio_em,fim_em,preco_total_contratado,percentual_deposito_contratado)
 VALUES(quadra,atleta,esporte,((now() AT TIME ZONE 'America/Sao_Paulo')::date+2+time '10:00') AT TIME ZONE 'America/Sao_Paulo',
 ((now() AT TIME ZONE 'America/Sao_Paulo')::date+2+time '11:00') AT TIME ZONE 'America/Sao_Paulo',90,30);
END $$;
""");
            Flyway.configure()
                    .dataSource(url, BancoTeste.usuario(), BancoTeste.senha())
                    .target("4")
                    .load()
                    .migrate();
            comando.executeUpdate(
                    """
                    INSERT INTO reservas.reservas(quadra_id,atleta_id,esporte_id,inicio_em,fim_em,status,
                        preco_total_contratado,percentual_deposito_contratado,modalidade_reserva)
                    SELECT quadra_id,atleta_id,esporte_id,inicio_em+interval '6 hours',fim_em+interval '6 hours',
                        'SOLICITADA',90,0,'PRESENCIAL' FROM reservas.reservas
                    """);
            String consulta =
                    """
                    SELECT jsonb_build_object(
                    'reservas',(SELECT jsonb_agg((to_jsonb(r)-'percentual_deposito_contratado'-'percentual_pagamento_contratado' || jsonb_build_object('percentual_pagamento',COALESCE(to_jsonb(r)->'percentual_pagamento_contratado',to_jsonb(r)->'percentual_deposito_contratado')))-'beneficio_id'-'percentual_beneficio_contratado'-'remarcada_de_id'-'unidade_cobranca_contratada'-'preco_unitario_contratado'-'duracao_contratada_minutos'-'preco_integral_contratado'-'regra_pagamento'-'modalidade_reserva'-'registrada_por_usuario_id'-'bloqueada_em'-'cliente_nome'-'cliente_cpf'-'presencial_inicio_imediato' ORDER BY r.id) FROM reservas.reservas r),
                    'ocupacoes',(SELECT jsonb_agg(to_jsonb(o) ORDER BY o.id) FROM reservas.ocupacoes_quadra o),
                    'usuarios',(SELECT jsonb_agg(to_jsonb(u) ORDER BY u.id) FROM identidade.usuarios u),
                    'sessoes',(SELECT jsonb_agg(to_jsonb(s) ORDER BY s.id) FROM identidade.sessoes_usuarios s),
                    'arenas',(SELECT jsonb_agg(to_jsonb(a)-'percentual_regra_deposito'-'foto_conteudo'-'foto_tipo'-'foto_versao' ORDER BY a.id) FROM catalogo.arenas a))
                    """;
            String antes = valor(conexao, consulta);
            Flyway.configure()
                    .dataSource(url, BancoTeste.usuario(), BancoTeste.senha())
                    .target("13")
                    .load()
                    .migrate();
            comando.executeUpdate(
                    """
                    INSERT INTO financeiro.pagamentos(reserva_id,valor_total,valor_deposito_exigido)
                    SELECT id,90,27 FROM reservas.reservas WHERE modalidade_reserva='ONLINE'
                    """);
            var protegida =
                    Flyway.configure()
                            .dataSource(url, BancoTeste.usuario(), BancoTeste.senha())
                            .load();
            assertThrows(org.flywaydb.core.api.FlywayException.class, protegida::migrate);
            assertEquals("1", valor(conexao, "SELECT count(*) FROM financeiro.pagamentos"));
            assertEquals("13", protegida.info().current().getVersion().toString());
            // Remove apenas a linha fictícia que este teste acabou de criar no banco dedicado.
            comando.executeUpdate("DELETE FROM financeiro.pagamentos");
            var atualizacao =
                    Flyway.configure()
                            .dataSource(url, BancoTeste.usuario(), BancoTeste.senha())
                            .load();
            var pendentes = atualizacao.info().pending();
            assertEquals(pendentes.length, atualizacao.migrate().migrationsExecuted);
            assertEquals(
                    pendentes[pendentes.length - 1].getVersion(),
                    atualizacao.info().current().getVersion());
            assertEquals(true, atualizacao.validateWithResult().validationSuccessful);
            assertEquals(antes, valor(conexao, consulta));
            assertEquals(
                    "0",
                    valor(
                            conexao,
                            "SELECT count(*) FROM catalogo.arenas WHERE foto_conteudo IS NOT NULL"
                                + " OR foto_tipo IS NOT NULL OR foto_versao<>0"));
            assertEquals(
                    "0",
                    valor(
                            conexao,
                            "SELECT count(*) FROM catalogo.quadras WHERE foto_conteudo IS NOT NULL"
                                + " OR foto_tipo IS NOT NULL OR foto_versao<>0"));
            assertEquals(
                    "ONLINE",
                    valor(
                            conexao,
                            "SELECT modalidade_reserva FROM reservas.reservas WHERE"
                                    + " modalidade_reserva='ONLINE'"));
            assertEquals(
                    "1",
                    valor(
                            conexao,
                            "SELECT count(*) FROM reservas.reservas WHERE status='SOLICITADA' AND"
                                + " registrada_por_usuario_id IS NULL AND bloqueada_em IS NULL"));
            assertEquals(
                    "P0001",
                    assertThrows(
                                    SQLException.class,
                                    () ->
                                            comando.executeUpdate(
                                                    "UPDATE reservas.reservas SET"
                                                            + " status='CONFIRMADA' WHERE"
                                                            + " modalidade_reserva='ONLINE'"))
                            .getSQLState());
            String novo =
                    """
                    INSERT INTO reservas.reservas(quadra_id,esporte_id,inicio_em,fim_em,status,preco_total_contratado,
                        percentual_pagamento_contratado,modalidade_reserva,registrada_por_usuario_id)
                    SELECT r.quadra_id,r.esporte_id,r.inicio_em+interval '4 hours',r.fim_em+interval '4 hours',
                        'CONFIRMADA',90,0,'PRESENCIAL',a.proprietario_id
                    FROM reservas.reservas r JOIN catalogo.quadras q ON q.id=r.quadra_id JOIN catalogo.arenas a ON a.id=q.arena_id
                    WHERE r.modalidade_reserva='ONLINE' RETURNING rtrim(id::text)
                    """;
            String id1 = valor(conexao, novo);
            assertEquals("2", valor(conexao, "SELECT count(*) FROM reservas.ocupacoes_quadra"));
            assertEquals(
                    "23P01",
                    assertThrows(SQLException.class, () -> valor(conexao, novo)).getSQLState());
            assertEquals(
                    "0",
                    valor(
                            conexao,
                            "SELECT count(*) FROM reservas.reservas WHERE atleta_id IS NOT NULL AND"
                                + " id='"
                                    + id1
                                    + "'"));
            assertEquals(
                    "23514",
                    assertThrows(
                                    SQLException.class,
                                    () ->
                                            comando.executeUpdate(
                                                    "UPDATE reservas.reservas SET"
                                                            + " cliente_nome='Outro' WHERE id='"
                                                            + id1
                                                            + "'"))
                            .getSQLState());
            assertEquals(
                    "23514",
                    assertThrows(
                                    SQLException.class,
                                    () ->
                                            valor(
                                                    conexao,
                                                    novo.replace(
                                                            "'CONFIRMADA',90", "'SOLICITADA',90")))
                            .getSQLState());
            comando.executeUpdate(
                    "UPDATE reservas.reservas SET expira_em=now()-interval '1 second' WHERE"
                            + " modalidade_reserva='ONLINE'");
            assertEquals(
                    "1",
                    valor(
                            conexao,
                            """
                            SELECT count(*) FROM catalogo.juppi_buscar_espacos_disponiveis(-16.68,-49.25,
                            (SELECT inicio_em FROM reservas.reservas WHERE modalidade_reserva='ONLINE'),
                            (SELECT fim_em FROM reservas.reservas WHERE modalidade_reserva='ONLINE'))
                            """),
                    "A busca deve ignorar checkout vencido mesmo antes do agendador.");
            assertEquals("1", valor(conexao, "SELECT reservas.juppi_expirar_reservas_pendentes()"));
            assertEquals("1", valor(conexao, "SELECT count(*) FROM reservas.ocupacoes_quadra"));
            comando.executeUpdate(
                    "UPDATE reservas.reservas SET status='CONFIRMADA' WHERE status='SOLICITADA'");
            assertEquals("2", valor(conexao, "SELECT count(*) FROM reservas.ocupacoes_quadra"));
            assertEquals(
                    "1",
                    valor(
                            conexao,
                            "SELECT count(*) FROM reservas.reservas WHERE"
                                + " modalidade_reserva='PRESENCIAL' AND registrada_por_usuario_id"
                                + " IS NULL AND bloqueada_em IS NULL AND status='CONFIRMADA'"));
        }
    }
}
