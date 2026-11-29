package com.Juppi.serve.catalogo.aplicacao;

import com.Juppi.serve.catalogo.dominio.HorarioSemanal;

import java.util.List;
import java.util.UUID;

public interface GerenciarFuncionamento {

    List<HorarioSemanal> consultar(UUID usuario, UUID quadra);

    List<HorarioSemanal> substituir(UUID usuario, UUID quadra, List<HorarioSemanal> horarios);
}
