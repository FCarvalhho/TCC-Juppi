package com.Juppi.serve.catalogo.dominio;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public interface RepositorioAgenda {

    List<HorarioSemanal> funcionamento(UUID quadra);

    void substituirFuncionamento(UUID quadra, List<HorarioSemanal> horarios);

    List<IntervaloOcupado> ocupacoes(UUID quadra, Instant inicio, Instant fim);

    boolean alteracaoAfetaCompromissos(UUID quadra);
}
