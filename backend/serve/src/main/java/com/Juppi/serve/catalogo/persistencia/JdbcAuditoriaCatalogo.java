package com.Juppi.serve.catalogo.persistencia;

import com.Juppi.serve.catalogo.dominio.*;

import org.springframework.jdbc.core.ConnectionCallback;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public class JdbcAuditoriaCatalogo implements RegistrarAuditoriaCatalogo {
    private final JdbcTemplate banco;

    public JdbcAuditoriaCatalogo(JdbcTemplate banco) {
        this.banco = banco;
    }

    @Override
    public void registrar(
            UUID usuario,
            TipoRecursoCatalogo tipo,
            UUID recurso,
            TipoAcaoCatalogo acao,
            List<String> camposAlterados) {
        banco.execute(
                (ConnectionCallback<Integer>)
                        conexao -> {
                            var campos =
                                    conexao.createArrayOf(
                                            "text", camposAlterados.toArray(String[]::new));
                            try (var comando =
                                    conexao.prepareStatement(
                                            "INSERT INTO"
                                                    + " catalogo.eventos_catalogo(usuario_id,tipo_recurso,recurso_id,acao,campos_alterados)"
                                                    + " VALUES(?,?,?,?,?)")) {
                                comando.setObject(1, usuario);
                                comando.setString(2, tipo.name());
                                comando.setObject(3, recurso);
                                comando.setString(4, acao.name());
                                comando.setArray(5, campos);
                                return comando.executeUpdate();
                            } finally {
                                campos.free();
                            }
                        });
    }
}
