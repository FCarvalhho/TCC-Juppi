package com.Juppi.serve.reservas.aplicacao;

import static com.Juppi.serve.comum.dominio.CodigoErro.CONFLITO;
import static com.Juppi.serve.comum.dominio.CodigoErro.ENTRADA_INVALIDA;
import static com.Juppi.serve.comum.dominio.CodigoErro.NAO_ENCONTRADO;
import static com.Juppi.serve.comum.dominio.FalhaNegocio.exigir;

import com.Juppi.serve.catalogo.aplicacao.AutorizacaoCatalogo;
import com.Juppi.serve.catalogo.dominio.PoliticaAgenda;
import com.Juppi.serve.catalogo.dominio.RepositorioAgenda;
import com.Juppi.serve.catalogo.dominio.RepositorioQuadras;
import com.Juppi.serve.comum.dominio.FalhaNegocio;
import com.Juppi.serve.comum.dominio.UnidadeDeTrabalho;
import com.Juppi.serve.reservas.dominio.ModoInicioPresencial;
import com.Juppi.serve.reservas.dominio.RegistroPresencial;
import com.Juppi.serve.reservas.dominio.RepositorioPresenciais;
import com.Juppi.serve.reservas.dominio.RepositorioReservas;
import com.Juppi.serve.reservas.dominio.ReservaPresencial;
import com.Juppi.serve.reservas.dominio.SituacaoRecebimentoPresencial;
import com.Juppi.serve.reservas.dominio.StatusReserva;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.UUID;

public final class ServicoPresenciais implements GerenciarPresenciais {
    private final RepositorioPresenciais presenciais;
    private final RepositorioReservas reservas;
    private final RepositorioQuadras quadras;
    private final RepositorioAgenda agenda;
    private final AutorizacaoCatalogo autorizacao;
    private final PoliticaAgenda politica;
    private final UnidadeDeTrabalho transacoes;
    private final Clock relogio;

    public ServicoPresenciais(
            RepositorioPresenciais presenciais,
            RepositorioReservas reservas,
            RepositorioQuadras quadras,
            RepositorioAgenda agenda,
            AutorizacaoCatalogo autorizacao,
            PoliticaAgenda politica,
            UnidadeDeTrabalho transacoes,
            Clock relogio) {
        this.presenciais = presenciais;
        this.reservas = reservas;
        this.quadras = quadras;
        this.agenda = agenda;
        this.autorizacao = autorizacao;
        this.politica = politica;
        this.transacoes = transacoes;
        this.relogio = relogio;
    }

    public ReservaPresencial registrar(UUID ator, UUID arena, RegistroPresencial dados) {
        return transacoes.executar(() -> {
            autorizacao.arenaDoUsuario(ator, arena);
            exigir(
                    dados != null && dados.quadraId() != null && dados.modoInicio() != null,
                    ENTRADA_INVALIDA,
                    "Informe a quadra e o modo de início.");
            var q = autorizacao.bloquearQuadraDoUsuario(ator, dados.quadraId());
            exigir(q.arenaId().equals(arena), NAO_ENCONTRADO, "Quadra não encontrada nesta arena.");
            exigir(q.disponivel(), CONFLITO, "Quadra ou arena indisponível.");
            exigir(
                    quadras.modalidadeDisponivel(q.id(), dados.esporteId()),
                    ENTRADA_INVALIDA,
                    "Modalidade indisponível nesta quadra.");
            var nome = limpar(dados.nomeCliente());
            var cpf = limpar(dados.cpfCliente());
            exigir(
                    nome == null || nome.length() <= 200,
                    ENTRADA_INVALIDA,
                    "Nome do cliente muito longo.");
            exigir(
                    cpf == null || cpf.matches("[0-9]{11}"),
                    ENTRADA_INVALIDA,
                    "Informe CPF com 11 dígitos, sem pontuação, ou deixe vazio.");
            OffsetDateTime inicio;
            var orcamento = q.cobranca().orcar(dados.quantidadeHoras());
            var duracao = java.time.Duration.ofMinutes(orcamento.duracaoMinutos());
            if (dados.modoInicio() == ModoInicioPresencial.IMEDIATO) {
                exigir(
                        dados.inicio() == null,
                        ENTRADA_INVALIDA,
                        "No início imediato, o horário é definido pelo servidor.");
                inicio = relogio.instant().atOffset(ZoneOffset.UTC);
                politica.validarInicioImediato(
                        inicio, q.fuso(), agenda.funcionamento(q.id()), duracao);
            } else {
                inicio = dados.inicio();
                politica.validarSolicitacao(
                        inicio, q.fuso(), agenda.funcionamento(q.id()), duracao);
            }
            var fim = inicio.plus(duracao);
            exigir(
                    agenda.ocupacoes(q.id(), inicio.toInstant(), fim.toInstant()).isEmpty(),
                    CONFLITO,
                    "Este horário já está ocupado.");
            var normalizado =
                    new RegistroPresencial(
                            q.id(),
                            dados.esporteId(),
                            dados.modoInicio(),
                            dados.inicio(),
                            nome,
                            cpf,
                            dados.quantidadeHoras());
            var id = presenciais.criar(ator, normalizado, inicio, orcamento);
            return obter(id);
        });
    }

    public ReservaPresencial consultar(UUID ator, UUID id) {
        var r = obter(id);
        autorizacao.arenaDoUsuario(ator, r.reserva().arenaId());
        return r;
    }

    public ReservaPresencial receber(UUID ator, UUID id, BigDecimal valor) {
        return transacoes.executar(() -> {
            var r = bloquear(ator, id);
            exigir(
                    valor != null && valor.compareTo(r.reserva().precoTotal()) == 0,
                    ENTRADA_INVALIDA,
                    "Registre somente a quitação integral do valor contratado.");
            exigir(
                    java.util.Set.of(
                                    StatusReserva.CONFIRMADA,
                                    StatusReserva.CONCLUIDA,
                                    StatusReserva.AUSENCIA)
                            .contains(r.reserva().status()),
                    CONFLITO,
                    "Esta reserva não permite novo recebimento.");
            if (r.situacaoRecebimento() == SituacaoRecebimentoPresencial.PENDENTE)
                presenciais.receber(id, ator, valor);
            return obter(id);
        });
    }

    public ReservaPresencial cancelar(UUID ator, UUID id, String motivo) {
        exigir(
                motivo != null && !motivo.isBlank() && motivo.length() <= 1000,
                ENTRADA_INVALIDA,
                "Informe o motivo do cancelamento, com até 1000 caracteres.");
        return transacoes.executar(() -> {
            var r = bloquear(ator, id);
            if (r.reserva().status() == StatusReserva.CANCELADA_PELO_PROPRIETARIO) return r;
            exigir(
                    r.reserva().status() == StatusReserva.CONFIRMADA,
                    CONFLITO,
                    "Esta reserva não permite cancelamento presencial.");
            presenciais.cancelar(id, ator, motivo.strip());
            return obter(id);
        });
    }

    private ReservaPresencial bloquear(UUID ator, UUID id) {
        var conhecida = consultar(ator, id);
        // Mesma ordem da criação: quadra antes da reserva.
        autorizacao.bloquearQuadraDoUsuario(ator, conhecida.reserva().quadraId());
        reservas.bloquear(id).orElseThrow(() -> FalhaNegocio.naoEncontrado("Reserva"));
        return obter(id);
    }

    private ReservaPresencial obter(UUID id) {
        return presenciais
                .buscar(id)
                .orElseThrow(() -> FalhaNegocio.naoEncontrado("Reserva presencial"));
    }

    private static String limpar(String valor) {
        return valor == null || valor.isBlank() ? null : valor.strip();
    }
}
