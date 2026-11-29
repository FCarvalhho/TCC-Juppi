package com.Juppi.serve.catalogo.aplicacao;

import static com.Juppi.serve.comum.dominio.CodigoErro.NAO_ENCONTRADO;
import static com.Juppi.serve.comum.dominio.FalhaNegocio.exigir;

import com.Juppi.serve.catalogo.dominio.HorarioDisponivel;
import com.Juppi.serve.catalogo.dominio.PoliticaAgenda;
import com.Juppi.serve.catalogo.dominio.RepositorioAgenda;
import com.Juppi.serve.catalogo.dominio.RepositorioQuadras;
import com.Juppi.serve.comum.dominio.FalhaNegocio;
import com.Juppi.serve.reservas.dominio.RepositorioConfiguracaoReservas;

import java.time.Duration;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public final class ServicoDisponibilidade implements ConsultarDisponibilidade {
    private final RepositorioQuadras quadras;
    private final RepositorioAgenda agenda;
    private final PoliticaAgenda politica;
    private final RepositorioConfiguracaoReservas configuracoes;

    public ServicoDisponibilidade(
            RepositorioQuadras quadras, RepositorioAgenda agenda, PoliticaAgenda politica) {
        this(quadras, agenda, politica, null);
    }

    public ServicoDisponibilidade(
            RepositorioQuadras quadras,
            RepositorioAgenda agenda,
            PoliticaAgenda politica,
            RepositorioConfiguracaoReservas configuracoes) {
        this.quadras = quadras;
        this.agenda = agenda;
        this.politica = politica;
        this.configuracoes = configuracoes;
    }

    @Override
    public List<HorarioDisponivel> consultar(UUID id, LocalDate data) {
        var quadra =
                quadras.buscarContexto(id).orElseThrow(() -> FalhaNegocio.naoEncontrado("Quadra"));
        exigir(quadra.disponivel(), NAO_ENCONTRADO, "Quadra não encontrada.");
        politica.validarConsulta(data, quadra.fuso());
        var ocupacoes =
                agenda.ocupacoes(
                        id,
                        data.atStartOfDay(quadra.fuso()).toInstant(),
                        data.plusDays(1).atStartOfDay(quadra.fuso()).toInstant());
        var orcamento = quadra.cobranca().orcar(null);
        int antecedencia =
                configuracoes == null
                        ? 30
                        : configuracoes.buscar(quadra.arenaId()).antecedenciaMinutos();
        return politica
                .gerarDisponibilidade(
                        data,
                        quadra.fuso(),
                        agenda.funcionamento(id),
                        ocupacoes,
                        orcamento.precoIntegral(),
                        Duration.ofMinutes(orcamento.duracaoMinutos()),
                        antecedencia)
                .stream()
                .map(h ->
                        new HorarioDisponivel(
                                h.inicio(),
                                h.fim(),
                                h.preco(),
                                orcamento.unidade(),
                                orcamento.duracaoMinutos()))
                .toList();
    }
}
