package com.Juppi.serve.financeiro.aplicacao;

import static com.Juppi.serve.comum.dominio.CodigoErro.ACESSO_NEGADO;
import static com.Juppi.serve.comum.dominio.CodigoErro.CONFLITO;
import static com.Juppi.serve.comum.dominio.CodigoErro.ENTRADA_INVALIDA;
import static com.Juppi.serve.comum.dominio.CodigoErro.NAO_ENCONTRADO;
import static com.Juppi.serve.comum.dominio.CodigoErro.SERVICO_INDISPONIVEL;
import static com.Juppi.serve.comum.dominio.FalhaNegocio.exigir;

import com.Juppi.serve.catalogo.dominio.PoliticaAgenda;
import com.Juppi.serve.catalogo.dominio.RepositorioAgenda;
import com.Juppi.serve.catalogo.dominio.RepositorioQuadras;
import com.Juppi.serve.comum.dominio.FalhaNegocio;
import com.Juppi.serve.comum.dominio.UnidadeDeTrabalho;
import com.Juppi.serve.financeiro.dominio.CheckoutProvedor;
import com.Juppi.serve.financeiro.dominio.CheckoutReserva;
import com.Juppi.serve.financeiro.dominio.CobrancaProvedor;
import com.Juppi.serve.financeiro.dominio.EventoProvedor;
import com.Juppi.serve.financeiro.dominio.FalhaProvedor;
import com.Juppi.serve.financeiro.dominio.GatewayPagamento;
import com.Juppi.serve.financeiro.dominio.NovaReservaOnline;
import com.Juppi.serve.financeiro.dominio.PoliticaPagamentoOnline;
import com.Juppi.serve.financeiro.dominio.RecebimentoOnline;
import com.Juppi.serve.financeiro.dominio.RepositorioCheckouts;
import com.Juppi.serve.financeiro.dominio.SituacaoRecebimentoOnline;
import com.Juppi.serve.identidade.dominio.RepositorioIdentidade;
import com.Juppi.serve.reservas.dominio.RepositorioConfiguracaoReservas;
import com.Juppi.serve.reservas.dominio.RepositorioReservas;
import com.Juppi.serve.reservas.dominio.StatusReserva;

import java.time.Clock;
import java.util.List;
import java.util.Objects;
import java.util.Optional;
import java.util.UUID;
import java.util.function.Function;

/** Coordena transações locais curtas; chamadas ao provedor ocorrem fora dos locks do banco. */
public final class ServicoPagamentosOnline
        implements GerenciarPagamentosOnline, ProcessarPagamentos {
    private final RepositorioCheckouts checkouts;
    private final RepositorioReservas reservas;
    private final RepositorioQuadras quadras;
    private final RepositorioAgenda agenda;
    private final RepositorioIdentidade usuarios;
    private final RepositorioConfiguracaoReservas configuracoes;
    private final PoliticaAgenda politicaAgenda;
    private final PoliticaPagamentoOnline politica;
    private final GatewayPagamento gateway;
    private final UnidadeDeTrabalho transacoes;
    private final Clock relogio;
    private final com.Juppi.serve.reservas.dominio.RepositorioBeneficios beneficios;

    public ServicoPagamentosOnline(
            RepositorioCheckouts checkouts,
            RepositorioReservas reservas,
            RepositorioQuadras quadras,
            RepositorioAgenda agenda,
            RepositorioIdentidade usuarios,
            RepositorioConfiguracaoReservas configuracoes,
            PoliticaAgenda politicaAgenda,
            PoliticaPagamentoOnline politica,
            GatewayPagamento gateway,
            UnidadeDeTrabalho transacoes,
            Clock relogio,
            com.Juppi.serve.reservas.dominio.RepositorioBeneficios beneficios) {
        this.checkouts = checkouts;
        this.reservas = reservas;
        this.quadras = quadras;
        this.agenda = agenda;
        this.usuarios = usuarios;
        this.configuracoes = configuracoes;
        this.politicaAgenda = politicaAgenda;
        this.politica = politica;
        this.gateway = gateway;
        this.transacoes = transacoes;
        this.relogio = relogio;
        this.beneficios = beneficios;
    }

    private record Preparacao(CheckoutReserva checkout, boolean criarNoProvedor) {}

    public com.Juppi.serve.financeiro.dominio.PreviaReservaOnline prever(
            UUID atleta, NovaReservaOnline d) {
        exigir(
                d != null && d.quadraId() != null && d.inicio() != null,
                ENTRADA_INVALIDA,
                "Informe espaço e início.");
        exigir(usuarios.possuiAtleta(atleta), ACESSO_NEGADO, "Perfil de atleta necessário.");
        var q =
                quadras.buscarContexto(d.quadraId())
                        .orElseThrow(() -> FalhaNegocio.naoEncontrado("Quadra"));
        exigir(q.disponivel(), NAO_ENCONTRADO, "Quadra não encontrada.");
        var preco = q.cobranca().orcar(d.quantidadeHoras());
        politicaAgenda.validarSolicitacao(
                d.inicio(),
                q.fuso(),
                agenda.funcionamento(q.id()),
                java.time.Duration.ofMinutes(preco.duracaoMinutos()));
        politica.validarAntecedencia(
                relogio.instant(),
                d.inicio().toInstant(),
                configuracoes.buscar(q.arenaId()).antecedenciaMinutos());
        exigir(
                quadras.modalidadeDisponivel(q.id(), d.esporteId()),
                ENTRADA_INVALIDA,
                "Modalidade indisponível.");
        exigir(
                agenda.ocupacoes(
                                q.id(),
                                d.inicio().toInstant(),
                                d.inicio().plusMinutes(preco.duracaoMinutos()).toInstant())
                        .isEmpty(),
                CONFLITO,
                "Horário ocupado.");
        var valor = calcularValor(atleta, d, q, preco.precoIntegral());
        var cancelamento =
                politica.preverCancelamento(relogio.instant(), d.inicio().toInstant(), valor);
        return new com.Juppi.serve.financeiro.dominio.PreviaReservaOnline(
                preco,
                valor,
                preco.precoIntegral().subtract(valor),
                d.beneficioId(),
                cancelamento,
                cancelamento.aviso());
    }

    private java.math.BigDecimal calcularValor(
            UUID atleta,
            NovaReservaOnline d,
            com.Juppi.serve.catalogo.dominio.ContextoQuadra q,
            java.math.BigDecimal integral) {
        if (d.beneficioId() == null) return integral;
        var b =
                beneficios
                        .buscar(d.beneficioId())
                        .filter(x -> x.atletaId().equals(atleta))
                        .orElseThrow(() -> FalhaNegocio.naoEncontrado("Benefício"));
        return b.aplicar(atleta, q.arenaId(), d.inicio().toInstant(), relogio.instant(), integral);
    }

    public com.Juppi.serve.financeiro.dominio.CancelamentoPrevisto preverCancelamento(
            UUID atleta, UUID id) {
        var c = consultar(atleta, id);
        var pago =
                checkouts.recebimentos(id).stream()
                        .filter(RecebimentoOnline::confirmouReserva)
                        .map(RecebimentoOnline::valor)
                        .reduce(java.math.BigDecimal.ZERO, java.math.BigDecimal::add);
        var previa = politica.preverCancelamento(relogio.instant(), c.reserva().inicio(), pago);
        boolean estado =
                c.reserva().status() == StatusReserva.PAGAMENTO_PENDENTE
                        || c.reserva().status() == StatusReserva.CONFIRMADA;
        return new com.Juppi.serve.financeiro.dominio.CancelamentoPrevisto(
                estado && previa.permitido(),
                previa.percentualReembolso(),
                previa.valorPago(),
                previa.valorReembolso(),
                previa.valorRetido(),
                previa.aviso());
    }

    public CheckoutReserva iniciar(UUID atleta, UUID chave, NovaReservaOnline d) {
        if (d != null && d.beneficioId() == null)
            exigir(
                    gateway.disponivel(),
                    SERVICO_INDISPONIVEL,
                    "Pagamentos Sandbox ainda não estão configurados neste ambiente.");
        exigir(
                chave != null && d != null && d.quadraId() != null && d.inicio() != null,
                ENTRADA_INVALIDA,
                "Informe a chave de idempotência, quadra, modalidade, início e meio de pagamento.");
        Preparacao preparada =
                transacoes.executar(() -> {
                    checkouts.bloquearChave(atleta, chave);
                    var anterior = checkouts.porChave(atleta, chave);
                    if (anterior.isPresent()) {
                        exigir(
                                anterior.get().corresponde(d),
                                CONFLITO,
                                "A chave de idempotência já foi usada com outros dados.");
                        return new Preparacao(anterior.get(), false);
                    }
                    exigir(
                            usuarios.possuiAtleta(atleta),
                            ACESSO_NEGADO,
                            "Perfil de atleta necessário.");
                    var q =
                            quadras.bloquear(d.quadraId())
                                    .orElseThrow(() -> FalhaNegocio.naoEncontrado("Quadra"));
                    exigir(q.disponivel(), NAO_ENCONTRADO, "Quadra não encontrada.");
                    var orcamento = q.cobranca().orcar(d.quantidadeHoras());
                    politicaAgenda.validarSolicitacao(
                            d.inicio(),
                            q.fuso(),
                            agenda.funcionamento(q.id()),
                            java.time.Duration.ofMinutes(orcamento.duracaoMinutos()));
                    politica.validarAntecedencia(
                            relogio.instant(),
                            d.inicio().toInstant(),
                            configuracoes.buscar(q.arenaId()).antecedenciaMinutos());
                    exigir(
                            quadras.modalidadeDisponivel(q.id(), d.esporteId()),
                            ENTRADA_INVALIDA,
                            "Modalidade indisponível nesta quadra.");
                    var fim = d.inicio().plusMinutes(orcamento.duracaoMinutos());
                    exigir(
                            agenda.ocupacoes(q.id(), d.inicio().toInstant(), fim.toInstant())
                                    .isEmpty(),
                            CONFLITO,
                            "Este horário já está ocupado.");
                    exigir(
                            orcamento.precoIntegral().signum() > 0,
                            CONFLITO,
                            "Este horário não possui preço válido para pagamento on-line.");
                    var valor = calcularValor(atleta, d, q, orcamento.precoIntegral());
                    if (valor.signum() > 0) {
                        exigir(
                                d.metodo() != null,
                                ENTRADA_INVALIDA,
                                "Informe Pix ou cartão para o valor a pagar.");
                        exigir(
                                gateway.disponivel(),
                                SERVICO_INDISPONIVEL,
                                "Pagamentos Sandbox ainda não estão configurados neste ambiente.");
                    }
                    var criada = checkouts.criar(atleta, chave, d, q, valor);
                    if (valor.signum() == 0) checkouts.confirmarSemCobranca(criada.id());
                    return new Preparacao(criada, valor.signum() > 0);
                });
        if (preparada.criarNoProvedor()) {
            var c = preparada.checkout();
            try {
                var externo = gateway.criarCheckout(c);
                bloqueada(
                        c.id(),
                        atual -> {
                            checkouts.vincular(c.id(), externo);
                            return null;
                        });
            } catch (FalhaProvedor erro) {
                bloqueada(
                        c.id(),
                        atual -> {
                            checkouts.falharCriacao(c.id(), erro.resultadoIndeterminado());
                            return null;
                        });
            }
        }
        return obter(preparada.checkout().id());
    }

    public CheckoutReserva consultar(UUID atleta, UUID id) {
        var c = obter(id);
        exigir(
                Objects.equals(c.reserva().atletaId(), atleta),
                NAO_ENCONTRADO,
                "Checkout não encontrado.");
        return c;
    }

    public List<RecebimentoOnline> recebimentos(UUID atleta, UUID id) {
        consultar(atleta, id);
        return checkouts.recebimentos(id);
    }

    public CheckoutReserva sincronizar(UUID atleta, UUID id) {
        var existente = consultar(atleta, id);
        if (existente.checkoutExterno() == null
                && existente.reserva().status() != StatusReserva.PAGAMENTO_PENDENTE)
            return existente;
        exigir(gateway.disponivel(), SERVICO_INDISPONIVEL, "Pagamentos Sandbox indisponíveis.");
        try {
            sincronizarInterno(id);
            processarReembolsos(id);
        } catch (FalhaProvedor erro) {
            throw new FalhaNegocio(
                    SERVICO_INDISPONIVEL,
                    "Não foi possível consultar o provedor. Tente novamente em instantes.");
        }
        return obter(id);
    }

    public CheckoutReserva cancelar(UUID atleta, UUID id, String motivo) {
        exigir(
                motivo != null && !motivo.isBlank() && motivo.length() <= 1000,
                ENTRADA_INVALIDA,
                "Informe o motivo do cancelamento.");
        consultar(atleta, id);
        boolean cancelamentoNovo =
                bloqueada(
                        id,
                        c -> {
                            var r = c.reserva();
                            if (r.status() == StatusReserva.CANCELADA_PELO_ATLETA) return false;
                            exigir(
                                    r.status() == StatusReserva.PAGAMENTO_PENDENTE
                                            || r.status() == StatusReserva.CONFIRMADA,
                                    CONFLITO,
                                    "Esta reserva não permite cancelamento pelo atleta.");
                            if (r.status() == StatusReserva.CONFIRMADA)
                                exigir(
                                        politica.podeCancelar(
                                                relogio.instant(), r.inicio(), r.confirmadaEm()),
                                        CONFLITO,
                                        "A janela comercial de cancelamento não está disponível.");
                            int percentual =
                                    politica.preverCancelamento(
                                                    relogio.instant(), r.inicio(), r.precoTotal())
                                            .percentualReembolso();
                            checkouts.cancelar(id, atleta, motivo.strip(), percentual);
                            return true;
                        });
        // A obrigação de estorno já está persistida. A indisponibilidade do provedor não desfaz o
        // cancelamento.
        if (gateway.disponivel()) {
            var c = obter(id);
            if (cancelamentoNovo
                    && c.checkoutExterno() != null
                    && checkouts.recebimentos(id).isEmpty())
                try {
                    gateway.cancelarCheckout(c.checkoutExterno());
                } catch (FalhaProvedor ignorada) {
                }
            try {
                processarReembolsos(null);
            } catch (FalhaProvedor ignorada) {
            }
        }
        return obter(id);
    }

    public void receber(EventoProvedor evento) {
        exigir(
                evento != null
                        && evento.id() != null
                        && !evento.id().isBlank()
                        && evento.id().length() <= 200
                        && evento.tipo() != null
                        && evento.tipo().length() <= 80,
                ENTRADA_INVALIDA,
                "Evento de pagamento inválido.");
        transacoes.executar(() -> {
            checkouts.receberEvento(evento);
            return null;
        });
    }

    public void executarPendencias() {
        if (!gateway.disponivel()) return;
        for (var e : checkouts.eventosPendentes()) {
            try {
                var c = localizar(e);
                if (c.isEmpty()) {
                    checkouts.adiarEvento(e.id());
                    continue;
                }
                sincronizarInterno(c.get().id());
                if ("CHECKOUT_EXPIRED".equals(e.tipo()) || "CHECKOUT_CANCELED".equals(e.tipo()))
                    bloqueada(
                            c.get().id(),
                            atual -> {
                                checkouts.encerrarSemPagamento(atual.id());
                                return null;
                            });
                checkouts.concluirEvento(e.id());
            } catch (RuntimeException erro) {
                checkouts.adiarEvento(e.id());
            }
        }
        for (var id : checkouts.proximosParaSincronizar()) {
            try {
                sincronizarInterno(id);
            } catch (RuntimeException ignorada) {
            } finally {
                checkouts.registrarSincronizacao(id);
            }
        }
        processarReembolsos(null);
    }

    private Optional<CheckoutReserva> localizar(EventoProvedor e) {
        String externo = e.checkoutExterno();
        String referencia = e.referenciaExterna();
        if (externo == null && e.cobrancaExterna() != null) {
            var p = gateway.consultarCobranca(e.cobrancaExterna());
            externo = p.checkoutExterno();
            referencia = p.referenciaExterna();
        }
        if (externo != null) {
            var existente = checkouts.porCheckoutExterno(externo);
            if (existente.isPresent()) return existente;
        }
        // Recupera resposta de criação perdida quando o provedor devolve a referência enviada pelo
        // Juppi.
        if (externo != null && referencia != null)
            try {
                var c = checkouts.buscar(UUID.fromString(referencia));
                if (c.isPresent() && c.get().checkoutExterno() == null) {
                    String idExterno = externo;
                    String referenciaEsperada = c.get().id().toString();
                    boolean comprovada =
                            gateway.listarCobrancas(idExterno).stream()
                                    .anyMatch(p ->
                                            referenciaEsperada.equals(p.referenciaExterna())
                                                    && (p.checkoutExterno() == null
                                                            || idExterno.equals(
                                                                    p.checkoutExterno())));
                    if (!comprovada) return Optional.empty();
                    bloqueada(
                            c.get().id(),
                            atual -> {
                                if (atual.checkoutExterno() == null)
                                    checkouts.vincular(
                                            atual.id(), new CheckoutProvedor(idExterno, null));
                                return null;
                            });
                    return checkouts.buscar(c.get().id());
                }
            } catch (IllegalArgumentException ignorada) {
            }
        return Optional.empty();
    }

    private void sincronizarInterno(UUID id) {
        var c = obter(id);
        if (c.checkoutExterno() == null) return;
        for (var p : gateway.listarCobrancas(c.checkoutExterno())) {
            exigir(
                    p.id() != null
                            && p.valor() != null
                            && p.valor().signum() > 0
                            && p.metodo() != null,
                    CONFLITO,
                    "O provedor retornou uma cobrança incompatível com o checkout.");
            exigir(
                    p.checkoutExterno() == null || c.checkoutExterno().equals(p.checkoutExterno()),
                    CONFLITO,
                    "Cobrança de outro checkout.");
            exigir(
                    p.referenciaExterna() == null
                            || c.id().toString().equals(p.referenciaExterna()),
                    CONFLITO,
                    "Referência da cobrança incompatível com a reserva.");
            if (p.paga()) registrarPagamento(id, p);
            var conhecido = checkouts.recebimento(p.id());
            if (conhecido.isPresent() && conhecido.get().checkoutId().equals(id))
                transacoes.executar(() -> {
                    checkouts.conciliarEstornos(p);
                    if (conhecido.get().valorReembolso().signum() > 0
                            && p.valorDevolvido().compareTo(conhecido.get().valorReembolso()) >= 0)
                        checkouts.atualizarReembolso(p.id(), SituacaoRecebimentoOnline.REEMBOLSADO);
                    return null;
                });
        }
        checkouts.registrarSincronizacao(id);
    }

    private void registrarPagamento(UUID id, CobrancaProvedor p) {
        bloqueada(
                id,
                c -> {
                    var anterior = checkouts.recebimento(p.id());
                    if (anterior.isPresent()) {
                        exigir(
                                anterior.get().checkoutId().equals(id),
                                CONFLITO,
                                "Cobrança já vinculada a outra reserva.");
                        return null;
                    }
                    var q =
                            quadras.buscarContexto(c.reserva().quadraId())
                                    .orElseThrow(() -> FalhaNegocio.naoEncontrado("Quadra"));
                    boolean valorCorreto =
                            p.valor().compareTo(c.reserva().precoTotal()) == 0
                                    && p.metodo() == c.metodo();
                    boolean valida =
                            valorCorreto
                                    && p.valorDevolvido().signum() == 0
                                    && !p.reembolsoEmAndamento()
                                    && q.disponivel()
                                    && c.reserva().status() == StatusReserva.PAGAMENTO_PENDENTE
                                    && relogio.instant().isBefore(c.expiraEm())
                                    && relogio.instant().isBefore(c.reserva().inicio());
                    checkouts.registrarRecebimento(
                            id,
                            p,
                            valida,
                            !valorCorreto
                                    ? "VALOR_OU_MEIO_DIVERGENTE"
                                    : "FORA_DA_RETENCAO_OU_RESERVA_INDISPONIVEL");
                    return null;
                });
    }

    private void processarReembolsos(UUID somenteCheckout) {
        for (var r : checkouts.reembolsosPendentes()) {
            if (somenteCheckout != null && !r.checkoutId().equals(somenteCheckout)) continue;
            try {
                // Consulta antes de reenviar: um timeout anterior não autoriza duplicar estorno.
                var atual = gateway.consultarCobranca(r.id());
                if (!r.id().equals(atual.id())
                        || atual.valor() == null
                        || atual.valor().compareTo(r.valor()) != 0
                        || atual.metodo() != r.metodo()) continue;
                transacoes.executar(() -> {
                    checkouts.conciliarEstornos(atual);
                    return null;
                });
                if (r.valorReembolso().signum() > 0
                        && atual.valorDevolvido().compareTo(r.valorReembolso()) >= 0) {
                    atualizar(r.id(), SituacaoRecebimentoOnline.REEMBOLSADO);
                    continue;
                }
                if (atual.reembolsoEmAndamento()) {
                    atualizar(r.id(), SituacaoRecebimentoOnline.REEMBOLSO_EM_PROCESSAMENTO);
                    continue;
                }
                if (!atual.paga() || r.situacao() != SituacaoRecebimentoOnline.REEMBOLSO_PENDENTE)
                    continue;
                boolean minha = transacoes.executar(() -> checkouts.reivindicarReembolso(r.id()));
                if (!minha) continue;
                try {
                    var resultado =
                            gateway.reembolsar(
                                    r.id(), r.valorReembolso().subtract(atual.valorDevolvido()));
                    if (!r.id().equals(resultado.id())
                            || resultado.valor() == null
                            || resultado.valor().compareTo(r.valor()) != 0
                            || resultado.metodo() != r.metodo()) throw new FalhaProvedor(true);
                    transacoes.executar(() -> {
                        checkouts.conciliarEstornos(resultado);
                        return null;
                    });
                    atualizar(
                            r.id(),
                            resultado.valorDevolvido().compareTo(r.valorReembolso()) >= 0
                                    ? SituacaoRecebimentoOnline.REEMBOLSADO
                                    : SituacaoRecebimentoOnline.REEMBOLSO_EM_PROCESSAMENTO);
                } catch (FalhaProvedor erro) {
                    atualizar(
                            r.id(),
                            erro.resultadoIndeterminado()
                                    ? SituacaoRecebimentoOnline.REEMBOLSO_INDETERMINADO
                                    : SituacaoRecebimentoOnline.REEMBOLSO_PENDENTE);
                }
            } catch (FalhaProvedor ignorada) {
            }
        }
    }

    private void atualizar(String id, SituacaoRecebimentoOnline situacao) {
        transacoes.executar(() -> {
            checkouts.atualizarReembolso(id, situacao);
            return null;
        });
    }

    private <T> T bloqueada(UUID id, Function<CheckoutReserva, T> operacao) {
        return transacoes.executar(() -> {
            var conhecida = obter(id);
            quadras.bloquear(conhecida.reserva().quadraId())
                    .orElseThrow(() -> FalhaNegocio.naoEncontrado("Quadra"));
            reservas.bloquear(conhecida.reserva().id())
                    .orElseThrow(() -> FalhaNegocio.naoEncontrado("Reserva"));
            return operacao.apply(obter(id));
        });
    }

    private CheckoutReserva obter(UUID id) {
        return checkouts.buscar(id).orElseThrow(() -> FalhaNegocio.naoEncontrado("Checkout"));
    }
}
