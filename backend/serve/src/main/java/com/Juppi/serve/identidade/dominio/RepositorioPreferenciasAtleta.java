package com.Juppi.serve.identidade.dominio;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface RepositorioPreferenciasAtleta {
    Optional<PreferenciasAtleta> consultar(UUID usuario);

    Optional<FotoAtleta> foto(UUID usuario);

    void substituirInteresses(UUID usuario, List<Integer> esportes);

    void substituirFoto(UUID usuario, FotoAtleta foto);
}
