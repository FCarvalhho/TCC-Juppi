package com.Juppi.serve.catalogo.dominio;

import java.util.UUID;

public interface RegistrarAuditoriaModalidades {
    void registrar(UUID usuario, int modalidade, UUID arena, TipoEventoModalidade evento);
}
