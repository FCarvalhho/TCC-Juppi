package com.Juppi.serve.identidade.persistencia;

import com.Juppi.serve.comum.dominio.Paginacao;
import com.Juppi.serve.identidade.dominio.Credencial;
import com.Juppi.serve.identidade.dominio.DadosAtleta;
import com.Juppi.serve.identidade.dominio.DadosProprietario;
import com.Juppi.serve.identidade.dominio.PapelUsuario;
import com.Juppi.serve.identidade.dominio.Perfil;
import com.Juppi.serve.identidade.dominio.ProprietarioResumo;
import com.Juppi.serve.identidade.dominio.RepositorioIdentidade;
import com.Juppi.serve.identidade.dominio.SituacaoValidacao;
import com.Juppi.serve.identidade.dominio.TipoEventoAutenticacao;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.Arrays;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public class JdbcRepositorioIdentidade implements RepositorioIdentidade {
    private final JdbcTemplate jdbc;

    public JdbcRepositorioIdentidade(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public Optional<Credencial> credencial(String email) {
        return jdbc
                .query(
                        """
                        SELECT u.id,u.email,u.ativo,u.email_confirmado_em,c.hash_senha,c.bloqueado_ate FROM identidade.usuarios u
                        JOIN identidade.credenciais_usuarios c ON c.usuario_id=u.id WHERE lower(btrim(u.email))=? AND u.excluido_em IS NULL
                        """,
                        (rs, n) ->
                                new Credencial(
                                        rs.getObject("id", UUID.class),
                                        rs.getString("email"),
                                        rs.getString("hash_senha"),
                                        rs.getBoolean("ativo"),
                                        rs.getTimestamp("bloqueado_ate") == null
                                                ? null
                                                : rs.getTimestamp("bloqueado_ate").toInstant(),
                                        rs.getTimestamp("email_confirmado_em") != null),
                        email)
                .stream()
                .findFirst();
    }

    @Override
    public UUID criarConta(String email, String hash, PapelUsuario papel, boolean confirmado) {
        UUID id =
                jdbc.queryForObject(
                        "INSERT INTO identidade.usuarios(email,email_confirmado_em) VALUES(?,CASE"
                                + " WHEN ? THEN now() ELSE NULL END) RETURNING id",
                        UUID.class,
                        email,
                        confirmado);
        jdbc.update(
                "INSERT INTO identidade.credenciais_usuarios(usuario_id,hash_senha) VALUES(?,?)",
                id,
                hash);
        jdbc.update(
                "INSERT INTO identidade.usuarios_papeis(usuario_id,papel)"
                        + " VALUES(?,?::identidade.papel_usuario)",
                id,
                papel.name());
        return id;
    }

    @Override
    public void adicionarAtleta(UUID id, DadosAtleta d) {
        jdbc.update(
                "INSERT INTO identidade.atletas(id,nome_completo,cpf,data_nascimento)"
                        + " VALUES(?,?,?,?)",
                id,
                d.nomeCompleto().trim(),
                d.cpf(),
                java.sql.Date.valueOf(d.dataNascimento()));
        jdbc.update(
                "INSERT INTO identidade.usuarios_papeis(usuario_id,papel) VALUES(?,'ATLETA') ON"
                        + " CONFLICT DO NOTHING",
                id);
    }

    @Override
    public void adicionarProprietario(UUID id, DadosProprietario d) {
        jdbc.update(
                "INSERT INTO"
                        + " identidade.proprietarios(id,razao_social,tipo_documento,numero_documento,telefone)"
                        + " VALUES(?,?,?,?,?)",
                id,
                d.razaoSocial().trim(),
                d.tipoDocumento().name(),
                d.numeroDocumento(),
                d.telefone());
        jdbc.update(
                "INSERT INTO identidade.usuarios_papeis(usuario_id,papel) VALUES(?,'PROPRIETARIO')"
                        + " ON CONFLICT DO NOTHING",
                id);
    }

    @Override
    public List<PapelUsuario> papeis(UUID id) {
        return jdbc.query(
                "SELECT papel::text FROM identidade.usuarios_papeis WHERE usuario_id=? ORDER BY"
                        + " papel::text",
                (rs, n) -> PapelUsuario.valueOf(rs.getString(1)),
                id);
    }

    @Override
    public Optional<Perfil> perfil(UUID id) {
        return jdbc
                .query(
                        """
                        SELECT u.id,u.email,a.nome_completo,p.razao_social,
                        ARRAY(SELECT up.papel::text FROM identidade.usuarios_papeis up WHERE up.usuario_id=u.id ORDER BY up.papel::text) AS papeis
                        FROM identidade.usuarios u LEFT JOIN identidade.atletas a ON a.id=u.id AND a.excluido_em IS NULL
                        LEFT JOIN identidade.proprietarios p ON p.id=u.id AND p.excluido_em IS NULL
                        WHERE u.id=? AND u.ativo AND u.excluido_em IS NULL
                        """,
                        (rs, n) ->
                                new Perfil(
                                        rs.getObject("id", UUID.class),
                                        rs.getString("email"),
                                        mapearPapeis(rs),
                                        rs.getString("nome_completo"),
                                        rs.getString("razao_social")),
                        id)
                .stream()
                .findFirst();
    }

    static List<PapelUsuario> mapearPapeis(ResultSet rs) throws SQLException {
        var array = rs.getArray("papeis");
        try {
            return Arrays.stream((String[]) array.getArray()).map(PapelUsuario::valueOf).toList();
        } finally {
            array.free();
        }
    }

    @Override
    public boolean possuiAtleta(UUID id) {
        return Boolean.TRUE.equals(
                jdbc.queryForObject(
                        "SELECT EXISTS(SELECT 1 FROM identidade.atletas WHERE id=? AND excluido_em"
                                + " IS NULL)",
                        Boolean.class,
                        id));
    }

    @Override
    public boolean possuiProprietario(UUID id) {
        return Boolean.TRUE.equals(
                jdbc.queryForObject(
                        "SELECT EXISTS(SELECT 1 FROM identidade.proprietarios WHERE id=? AND"
                                + " excluido_em IS NULL)",
                        Boolean.class,
                        id));
    }

    @Override
    public Optional<SituacaoValidacao> situacaoProprietario(UUID id) {
        return jdbc
                .query(
                        "SELECT situacao_validacao::text FROM identidade.proprietarios WHERE id=?"
                                + " AND excluido_em IS NULL",
                        (rs, n) -> SituacaoValidacao.valueOf(rs.getString(1)),
                        id)
                .stream()
                .findFirst();
    }

    @Override
    public void registrarFalha(UUID id) {
        jdbc.update(
                """
                UPDATE identidade.credenciais_usuarios SET falhas_consecutivas=CASE
                WHEN bloqueado_ate IS NOT NULL AND bloqueado_ate<=now() THEN 1 ELSE falhas_consecutivas+1 END,
                bloqueado_ate=CASE WHEN bloqueado_ate IS NOT NULL AND bloqueado_ate<=now() THEN NULL
                WHEN falhas_consecutivas+1>=5 THEN now()+interval '15 minutes' ELSE bloqueado_ate END WHERE usuario_id=?
                """,
                id);
        evento(id, TipoEventoAutenticacao.LOGIN_FALHA);
    }

    @Override
    public void registrarSucesso(UUID id) {
        jdbc.update(
                "UPDATE identidade.credenciais_usuarios SET"
                        + " falhas_consecutivas=0,bloqueado_ate=NULL WHERE usuario_id=?",
                id);
        jdbc.update("UPDATE identidade.usuarios SET ultimo_login_em=now() WHERE id=?", id);
        evento(id, TipoEventoAutenticacao.LOGIN_SUCESSO);
    }

    @Override
    public void evento(UUID id, TipoEventoAutenticacao tipo) {
        jdbc.update(
                "INSERT INTO identidade.eventos_autenticacao(usuario_id,tipo)"
                        + " VALUES(?,?::identidade.tipo_evento_autenticacao)",
                id,
                tipo.name());
    }

    @Override
    public List<ProprietarioResumo> listarProprietarios(Paginacao pagina) {
        return jdbc.query(
                "SELECT id,razao_social,situacao_validacao::text FROM identidade.proprietarios"
                        + " WHERE excluido_em IS NULL ORDER BY criado_em,id LIMIT ? OFFSET ?",
                (rs, n) ->
                        new ProprietarioResumo(
                                rs.getObject("id", UUID.class),
                                rs.getString("razao_social"),
                                SituacaoValidacao.valueOf(rs.getString("situacao_validacao"))),
                Paginacao.TAMANHO,
                pagina.deslocamento());
    }

    @Override
    public boolean decidirProprietario(
            UUID id,
            UUID administrador,
            SituacaoValidacao situacao,
            String motivo,
            Instant instante) {
        return jdbc.update(
                        """
                        UPDATE identidade.proprietarios SET situacao_validacao=?::identidade.situacao_validacao,
                        validado_por_usuario_id=?,validado_em=?,motivo_validacao=? WHERE id=? AND excluido_em IS NULL
                        """,
                        situacao.name(),
                        administrador,
                        Timestamp.from(instante),
                        motivo,
                        id)
                == 1;
    }

    @Override
    public void bloquearInicializacao() {
        jdbc.execute("SELECT pg_advisory_xact_lock(746182001)");
    }

    @Override
    public boolean existeAdministrador() {
        return Boolean.TRUE.equals(
                jdbc.queryForObject(
                        """
                        SELECT EXISTS(SELECT 1 FROM identidade.usuarios_papeis p JOIN identidade.usuarios u ON u.id=p.usuario_id
                        WHERE p.papel='ADMINISTRADOR' AND u.ativo AND u.excluido_em IS NULL)
                        """,
                        Boolean.class));
    }
}
