package com.Juppi.serve.identidade.persistencia;

import com.Juppi.serve.identidade.dominio.PapelUsuario;
import com.Juppi.serve.identidade.dominio.RegistrarAuditoriaPerfil;
import com.Juppi.serve.identidade.dominio.TipoAcaoPerfil;

import org.springframework.jdbc.core.ConnectionCallback;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public class JdbcAuditoriaPerfis implements RegistrarAuditoriaPerfil {
    private final JdbcTemplate banco;

    public JdbcAuditoriaPerfis(JdbcTemplate banco) {
        this.banco = banco;
    }

    @Override
    public void registrar(
            UUID usuario, PapelUsuario perfil, TipoAcaoPerfil acao, List<String> camposAlterados) {
        banco.execute(
                (ConnectionCallback<Integer>)
                        conexao -> {
                            var campos =
                                    conexao.createArrayOf(
                                            "text", camposAlterados.toArray(String[]::new));
                            try (var comando =
                                    conexao.prepareStatement(
                                            """
                                            INSERT INTO identidade.eventos_perfil(usuario_id,perfil,acao,campos_alterados)
                                            VALUES(?,?::identidade.papel_usuario,?,?)
                                            """)) {
                                comando.setObject(1, usuario);
                                comando.setString(2, perfil.name());
                                comando.setString(3, acao.name());
                                comando.setArray(4, campos);
                                return comando.executeUpdate();
                            } finally {
                                campos.free();
                            }
                        });
    }
}
