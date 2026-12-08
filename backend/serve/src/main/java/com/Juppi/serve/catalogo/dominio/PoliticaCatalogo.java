package com.Juppi.serve.catalogo.dominio;

import static com.Juppi.serve.comum.dominio.CodigoErro.ENTRADA_INVALIDA;
import static com.Juppi.serve.comum.dominio.FalhaNegocio.exigir;

import java.math.BigDecimal;
import java.time.ZoneId;
import java.util.*;

public final class PoliticaCatalogo {
    public DadosArena normalizar(DadosArena dados) {
        exigir(dados != null, ENTRADA_INVALIDA, "Informe os dados da arena.");
        String estado = obrigatorio(dados.estado(), 2, "estado").toUpperCase(Locale.ROOT);
        exigir(estado.matches("[A-Z]{2}"), ENTRADA_INVALIDA, "Informe a sigla do estado.");
        exigir(
                dados.latitude() != null
                        && dados.latitude().abs().compareTo(BigDecimal.valueOf(90)) <= 0
                        && dados.longitude() != null
                        && dados.longitude().abs().compareTo(BigDecimal.valueOf(180)) <= 0,
                ENTRADA_INVALIDA,
                "Coordenadas inválidas.");
        String fuso =
                dados.fusoHorario() == null ? "America/Sao_Paulo" : dados.fusoHorario().strip();
        exigir(
                ZoneId.getAvailableZoneIds().contains(fuso),
                ENTRADA_INVALIDA,
                "Fuso horário inválido.");
        return new DadosArena(
                obrigatorio(dados.nome(), 100, "nome"),
                opcional(dados.descricao(), 2000, "descrição"),
                obrigatorio(dados.endereco(), 500, "endereço"),
                opcional(dados.bairro(), 100, "bairro"),
                obrigatorio(dados.cidade(), 100, "cidade"),
                estado,
                dados.latitude().setScale(8, java.math.RoundingMode.HALF_UP),
                dados.longitude().setScale(8, java.math.RoundingMode.HALF_UP),
                fuso,
                opcional(dados.telefoneContato(), 20, "telefone"));
    }

    public DadosQuadra normalizar(DadosQuadra dados) {
        exigir(dados != null, ENTRADA_INVALIDA, "Informe os dados da quadra.");
        exigir(dados.cobranca() != null, ENTRADA_INVALIDA, "Informe a cobrança do espaço.");
        dados.cobranca().validar();
        var modalidades = dados.esporteIds();
        exigir(
                modalidades != null
                        && !modalidades.isEmpty()
                        && modalidades.size() <= 30
                        && modalidades.stream()
                                .allMatch(modalidade -> modalidade != null && modalidade > 0)
                        && new HashSet<>(modalidades).size() == modalidades.size(),
                ENTRADA_INVALIDA,
                "Informe modalidades válidas, sem duplicações.");
        return new DadosQuadra(
                obrigatorio(dados.nome(), 50, "nome"),
                opcional(dados.descricao(), 2000, "descrição"),
                opcional(dados.tipoPiso(), 80, "tipo de piso"),
                dados.coberta(),
                modalidades.getFirst(),
                dados.cobranca().unidade() == UnidadeCobranca.POR_HORA
                        ? dados.cobranca().precoUnitario()
                        : null,
                modalidades.stream().sorted().toList(),
                dados.iluminada(),
                dados.cobranca());
    }

    public List<String> camposAlterados(Arena atual, DadosArena dados) {
        var campos = new ArrayList<String>();
        if (!Objects.equals(atual.nome(), dados.nome())) campos.add("nome");
        if (!Objects.equals(atual.descricao(), dados.descricao())) campos.add("descricao");
        if (!Objects.equals(atual.endereco(), dados.endereco())) campos.add("endereco");
        if (!Objects.equals(atual.bairro(), dados.bairro())) campos.add("bairro");
        if (!Objects.equals(atual.cidade(), dados.cidade())) campos.add("cidade");
        if (!Objects.equals(atual.estado(), dados.estado())) campos.add("estado");
        if (atual.latitude().compareTo(dados.latitude()) != 0) campos.add("latitude");
        if (atual.longitude().compareTo(dados.longitude()) != 0) campos.add("longitude");
        if (!Objects.equals(atual.fusoHorario(), dados.fusoHorario())) campos.add("fusoHorario");
        if (!Objects.equals(atual.telefoneContato(), dados.telefoneContato()))
            campos.add("telefoneContato");
        return List.copyOf(campos);
    }

    public boolean exigeNovaAprovacao(List<String> campos) {
        return campos.stream()
                .anyMatch(
                        Set.of(
                                        "nome",
                                        "endereco",
                                        "bairro",
                                        "cidade",
                                        "estado",
                                        "latitude",
                                        "longitude",
                                        "fusoHorario")
                                ::contains);
    }

    public List<String> camposAlterados(QuadraGerenciada atual, DadosQuadra dados) {
        var campos = new ArrayList<String>();
        if (!Objects.equals(atual.nome(), dados.nome())) campos.add("nome");
        if (!Objects.equals(atual.descricao(), dados.descricao())) campos.add("descricao");
        if (!Objects.equals(atual.tipoPiso(), dados.tipoPiso())) campos.add("tipoPiso");
        if (atual.coberta() != dados.coberta()) campos.add("coberta");
        if (atual.iluminada() != dados.iluminada()) campos.add("iluminada");
        if (atual.cobranca().precoUnitario().compareTo(dados.cobranca().precoUnitario()) != 0)
            campos.add(
                    dados.cobranca().unidade() == UnidadeCobranca.POR_HORA
                            ? "precoHora"
                            : "cobranca");
        if ((atual.cobranca().unidade() != dados.cobranca().unidade()
                        || !Objects.equals(
                                atual.cobranca().duracaoSessaoMinutos(),
                                dados.cobranca().duracaoSessaoMinutos()))
                && !campos.contains("cobranca")) campos.add("cobranca");
        if (!atual.modalidades().stream()
                .map(Esporte::id)
                .sorted()
                .toList()
                .equals(dados.esporteIds())) campos.add("modalidades");
        return List.copyOf(campos);
    }

    private String obrigatorio(String valor, int limite, String campo) {
        String texto = opcional(valor, limite, campo);
        exigir(texto != null, ENTRADA_INVALIDA, "Informe " + campo + ".");
        return texto;
    }

    private String opcional(String valor, int limite, String campo) {
        if (valor == null || valor.isBlank()) return null;
        String texto = valor.strip();
        exigir(
                texto.length() <= limite
                        && texto.codePoints()
                                .noneMatch(caractere ->
                                        Character.isISOControl(caractere)
                                                && !(campo.equals("descrição")
                                                        && (caractere == '\n'
                                                                || caractere == '\r'
                                                                || caractere == '\t'))),
                ENTRADA_INVALIDA,
                "Campo " + campo + " inválido.");
        return texto;
    }
}
