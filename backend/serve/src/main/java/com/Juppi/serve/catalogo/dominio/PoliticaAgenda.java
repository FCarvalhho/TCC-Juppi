package com.Juppi.serve.catalogo.dominio;

import static com.Juppi.serve.comum.dominio.CodigoErro.CONFLITO;
import static com.Juppi.serve.comum.dominio.CodigoErro.ENTRADA_INVALIDA;
import static com.Juppi.serve.comum.dominio.FalhaNegocio.exigir;

import com.Juppi.serve.comum.dominio.FalhaNegocio;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

/** Regras de tempo testáveis com Clock, sem dependências de Spring ou PostgreSQL. */
public final class PoliticaAgenda {
    public static final int LIMITE_DIAS = 90;
    public static final Duration DURACAO_RESERVA = Duration.ofMinutes(60);
    private final Clock relogio;

    public PoliticaAgenda(Clock relogio) {
        this.relogio = relogio;
    }

    public void validarConsulta(LocalDate data, ZoneId fuso) {
        LocalDate hoje = LocalDate.now(relogio.withZone(fuso));
        exigir(
                data != null && !data.isBefore(hoje) && !data.isAfter(hoje.plusDays(LIMITE_DIAS)),
                ENTRADA_INVALIDA,
                "Consulte datas entre hoje e os próximos 90 dias.");
    }

    public void validarSolicitacao(
            OffsetDateTime inicio, ZoneId fuso, List<HorarioSemanal> funcionamento) {
        validarSolicitacao(inicio, fuso, funcionamento, DURACAO_RESERVA);
    }

    public void validarSolicitacao(
            OffsetDateTime inicio,
            ZoneId fuso,
            List<HorarioSemanal> funcionamento,
            Duration duracao) {
        exigir(inicio != null, ENTRADA_INVALIDA, "Informe o início da reserva.");
        validarConsulta(inicio.atZoneSameInstant(fuso).toLocalDate(), fuso);
        exigir(
                inicio.toInstant().isAfter(relogio.instant())
                        && inicio.getSecond() == 0
                        && inicio.getNano() == 0,
                ENTRADA_INVALIDA,
                "Escolha um horário futuro, com precisão de minutos.");
        validarFuncionamentoDaReserva(inicio, fuso, funcionamento, duracao);
    }

    /** O início imediato é definido pelo servidor, preservando segundos reais sem retroagir. */
    public void validarInicioImediato(
            OffsetDateTime inicio, ZoneId fuso, List<HorarioSemanal> funcionamento) {
        validarInicioImediato(inicio, fuso, funcionamento, DURACAO_RESERVA);
    }

    public void validarInicioImediato(
            OffsetDateTime inicio,
            ZoneId fuso,
            List<HorarioSemanal> funcionamento,
            Duration duracao) {
        exigir(inicio != null, ENTRADA_INVALIDA, "Informe o início da reserva.");
        validarConsulta(inicio.atZoneSameInstant(fuso).toLocalDate(), fuso);
        validarFuncionamentoDaReserva(inicio, fuso, funcionamento, duracao);
    }

    private void validarFuncionamentoDaReserva(
            OffsetDateTime inicio,
            ZoneId fuso,
            List<HorarioSemanal> funcionamento,
            Duration duracao) {
        exigir(duracao != null && duracao.isPositive(), ENTRADA_INVALIDA, "Duração inválida.");
        var de = inicio.atZoneSameInstant(fuso);
        var ate = de.plus(duracao);
        boolean atende =
                de.toLocalDate().equals(ate.toLocalDate())
                        && funcionamento.stream()
                                .anyMatch(h ->
                                        h.diaDaSemana() == de.getDayOfWeek().getValue() % 7
                                                && !de.toLocalTime().isBefore(h.horaInicio())
                                                && !ate.toLocalTime().isAfter(h.horaFim()));
        exigir(atende, CONFLITO, "Reserva fora do funcionamento da quadra.");
    }

    public void validarConfirmacao(
            OffsetDateTime inicio, ZoneId fuso, List<HorarioSemanal> funcionamento) {
        try {
            validarSolicitacao(inicio, fuso, funcionamento);
        } catch (FalhaNegocio erro) {
            throw new FalhaNegocio(CONFLITO, erro.getMessage());
        }
    }

    public void validarFuncionamento(List<HorarioSemanal> horarios) {
        exigir(
                horarios != null && horarios.size() <= 28,
                ENTRADA_INVALIDA,
                "Informe até 28 intervalos semanais.");
        for (var h : horarios) {
            exigir(
                    h != null
                            && h.diaDaSemana() >= 0
                            && h.diaDaSemana() <= 6
                            && h.horaInicio() != null
                            && h.horaFim() != null,
                    ENTRADA_INVALIDA,
                    "Dia ou horário inválido.");
            exigir(
                    h.horaInicio().isBefore(h.horaFim())
                            && h.horaInicio().getSecond() == 0
                            && h.horaFim().getSecond() == 0
                            && h.horaInicio().getNano() == 0
                            && h.horaFim().getNano() == 0,
                    ENTRADA_INVALIDA,
                    "Informe intervalos válidos no mesmo dia, com precisão de minutos.");
        }
        for (int i = 0; i < horarios.size(); i++)
            for (int j = i + 1; j < horarios.size(); j++) {
                var a = horarios.get(i);
                var b = horarios.get(j);
                exigir(
                        a.diaDaSemana() != b.diaDaSemana()
                                || !a.horaInicio().isBefore(b.horaFim())
                                || !b.horaInicio().isBefore(a.horaFim()),
                        CONFLITO,
                        "Horários semanais sobrepostos.");
            }
    }

    public List<HorarioDisponivel> gerarDisponibilidade(
            LocalDate data,
            ZoneId fuso,
            List<HorarioSemanal> horarios,
            List<IntervaloOcupado> ocupacoes,
            BigDecimal preco) {
        return gerarDisponibilidade(data, fuso, horarios, ocupacoes, preco, DURACAO_RESERVA, 0);
    }

    public List<HorarioDisponivel> gerarDisponibilidade(
            LocalDate data,
            ZoneId fuso,
            List<HorarioSemanal> horarios,
            List<IntervaloOcupado> ocupacoes,
            BigDecimal preco,
            Duration duracao,
            int antecedenciaMinutos) {
        exigir(
                duracao != null && !duracao.isZero() && !duracao.isNegative(),
                ENTRADA_INVALIDA,
                "Duração inválida.");
        validarConsulta(data, fuso);
        Instant agora = relogio.instant();
        List<HorarioDisponivel> livres = new ArrayList<>();
        for (var h : horarios) {
            if (h.diaDaSemana() != data.getDayOfWeek().getValue() % 7) continue;
            var fechamento = data.atTime(h.horaFim()).atZone(fuso);
            for (var inicio = data.atTime(h.horaInicio()).atZone(fuso);
                    !inicio.plus(duracao).isAfter(fechamento);
                    inicio = inicio.plus(duracao)) {
                var fim = inicio.plus(duracao);
                Instant de = inicio.toInstant(), ate = fim.toInstant();
                if (de.isAfter(agora)
                        && !de.isBefore(agora.plus(Duration.ofMinutes(antecedenciaMinutos)))
                        && ocupacoes.stream().noneMatch(o -> o.sobrepoe(de, ate)))
                    livres.add(
                            new HorarioDisponivel(
                                    inicio.toOffsetDateTime(), fim.toOffsetDateTime(), preco));
            }
        }
        return livres.stream().sorted(Comparator.comparing(HorarioDisponivel::inicio)).toList();
    }
}
