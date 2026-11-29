package com.Juppi.serve.identidade.persistencia;

import com.Juppi.serve.identidade.dominio.*;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.util.Arrays;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public class JdbcRepositorioPreferenciasAtleta implements RepositorioPreferenciasAtleta {
    private final JdbcTemplate banco;

    public JdbcRepositorioPreferenciasAtleta(JdbcTemplate banco) {
        this.banco = banco;
    }

    @Override
    public Optional<PreferenciasAtleta> consultar(UUID usuario) {
        return banco
                .query(
                        """
                        SELECT a.foto_url,ARRAY(SELECT ae.esporte_id FROM identidade.atletas_esportes ae WHERE ae.atleta_id=a.id ORDER BY ae.esporte_id) AS esportes
                        FROM identidade.atletas a JOIN identidade.usuarios u ON u.id=a.id
                        WHERE a.id=? AND a.excluido_em IS NULL AND u.ativo AND u.excluido_em IS NULL
                        """,
                        (r, n) ->
                                new PreferenciasAtleta(
                                        r.getString(1),
                                        Arrays.asList((Integer[]) r.getArray(2).getArray())),
                        usuario)
                .stream()
                .findFirst();
    }

    @Override
    public Optional<FotoAtleta> foto(UUID usuario) {
        return banco
                .query(
                        "SELECT foto_conteudo,foto_tipo FROM identidade.atletas WHERE id=? AND excluido_em IS NULL AND foto_conteudo IS NOT NULL",
                        (r, n) -> new FotoAtleta(r.getBytes(1), r.getString(2)),
                        usuario)
                .stream()
                .findFirst();
    }

    @Override
    public void substituirInteresses(UUID usuario, List<Integer> esportes) {
        banco.update("DELETE FROM identidade.atletas_esportes WHERE atleta_id=?", usuario);
        for (var esporte : esportes)
            banco.update(
                    "INSERT INTO identidade.atletas_esportes(atleta_id,esporte_id) VALUES(?,?)",
                    usuario,
                    esporte);
        banco.update(
                "UPDATE identidade.atletas SET atualizado_em=clock_timestamp() WHERE id=?",
                usuario);
    }

    @Override
    public void substituirFoto(UUID usuario, FotoAtleta foto) {
        banco.update(
                "UPDATE identidade.atletas SET foto_conteudo=?,foto_tipo=?,foto_url=? WHERE id=?",
                foto == null ? null : foto.conteudo(),
                foto == null ? null : foto.tipo(),
                foto == null ? null : "/api/v1/usuarios/eu/atleta/foto",
                usuario);
    }
}
