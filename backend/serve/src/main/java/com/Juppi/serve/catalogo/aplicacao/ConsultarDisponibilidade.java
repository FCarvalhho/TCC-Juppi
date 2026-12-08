package com.Juppi.serve.catalogo.aplicacao;

import com.Juppi.serve.catalogo.dominio.HorarioDisponivel;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public interface ConsultarDisponibilidade {
    List<HorarioDisponivel> consultar(UUID quadra, LocalDate data);
}
