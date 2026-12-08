package com.Juppi.serve.catalogo.dominio;

import java.time.LocalTime;

public record HorarioSemanal(int diaDaSemana, LocalTime horaInicio, LocalTime horaFim) {}
