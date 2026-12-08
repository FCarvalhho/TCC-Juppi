package com.Juppi.serve.catalogo;

import static org.junit.jupiter.api.Assertions.*;

import com.Juppi.serve.catalogo.infraestrutura.GeoapifyCoordenadas;
import com.Juppi.serve.comum.dominio.FalhaNegocio;
import com.sun.net.httpserver.HttpServer;

import org.junit.jupiter.api.Test;

import java.net.*;
import java.net.http.HttpClient;
import java.nio.charset.StandardCharsets;

class GeoapifyCoordenadasTest {
    @Test
    void interpretaRespostaSemInventarCoordenadas() throws Exception {
        var servidor =
                HttpServer.create(new InetSocketAddress(InetAddress.getByName("127.0.0.1"), 0), 0);
        try {
            servidor.createContext(
                    "/geocode",
                    e -> {
                        var corpo =
                                "{\"results\":[{\"formatted\":\"Goiânia, GO\",\"lat\":-16.68,\"lon\":-49.25,\"timezone\":{\"name\":\"America/Sao_Paulo\"}}]}"
                                        .getBytes(StandardCharsets.UTF_8);
                        e.sendResponseHeaders(200, corpo.length);
                        e.getResponseBody().write(corpo);
                        e.close();
                    });
            servidor.start();
            var c =
                    new GeoapifyCoordenadas(
                            URI.create(
                                    "http://127.0.0.1:"
                                            + servidor.getAddress().getPort()
                                            + "/geocode"),
                            "chave-ficticia-de-teste",
                            HttpClient.newHttpClient());
            var r = c.buscar("Rua e cidade");
            assertEquals(1, r.size());
            assertEquals("-16.68", r.getFirst().latitude().toPlainString());
            assertEquals("America/Sao_Paulo", r.getFirst().fusoHorario());
        } finally {
            servidor.stop(0);
        }
    }

    @Test
    void respostaInvalidaEFaltaDeChaveNaoViraramPontoZero() throws Exception {
        var servidor =
                HttpServer.create(new InetSocketAddress(InetAddress.getByName("127.0.0.1"), 0), 0);
        try {
            servidor.createContext(
                    "/geocode",
                    e -> {
                        var corpo =
                                "{\"results\":[{\"formatted\":\"inválido\",\"lat\":190,\"lon\":0}]}"
                                        .getBytes(StandardCharsets.UTF_8);
                        e.sendResponseHeaders(200, corpo.length);
                        e.getResponseBody().write(corpo);
                        e.close();
                    });
            servidor.start();
            var base =
                    URI.create("http://127.0.0.1:" + servidor.getAddress().getPort() + "/geocode");
            assertThrows(
                    FalhaNegocio.class,
                    () ->
                            new GeoapifyCoordenadas(
                                            base,
                                            "chave-ficticia-de-teste",
                                            HttpClient.newHttpClient())
                                    .buscar("x"));
            assertThrows(
                    FalhaNegocio.class,
                    () ->
                            new GeoapifyCoordenadas(base, "", HttpClient.newHttpClient())
                                    .buscar("x"));
        } finally {
            servidor.stop(0);
        }
    }
}
