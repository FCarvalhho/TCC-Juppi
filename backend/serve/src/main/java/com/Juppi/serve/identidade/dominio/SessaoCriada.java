package com.Juppi.serve.identidade.dominio;

import java.time.Instant;

public record SessaoCriada(String token, Instant expiraEm) {
    @Override
    public String toString() {
        return "SessaoCriada[token=PROTEGIDO]";
    }
}
