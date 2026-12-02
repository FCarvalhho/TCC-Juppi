package com.Juppi.serve.identidade;

import static org.junit.jupiter.api.Assertions.*;

import com.Juppi.serve.identidade.infraestrutura.EnvioRecuperacaoSmtp;

import jakarta.mail.Session;
import jakarta.mail.internet.MimeMessage;

import org.junit.jupiter.api.Test;

import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.util.Properties;
import java.util.concurrent.*;

/** Protocolo SMTP exercitado contra servidor local de teste, sem serviço externo. */
class EnvioRecuperacaoSmtpTest {
    @Test
    void enviaLinkPeloProtocoloSmtpSemRetornarTokenNaApi() throws Exception {
        try (var servidor = new ServerSocket(0, 1, InetAddress.getByName("127.0.0.1"));
                var executor = Executors.newSingleThreadExecutor()) {
            servidor.setSoTimeout(8000);
            var recebido =
                    executor.submit(() -> {
                        try (var conexao = servidor.accept()) {
                            conexao.setSoTimeout(8000);
                            var entrada =
                                    new BufferedReader(
                                            new InputStreamReader(
                                                    conexao.getInputStream(),
                                                    StandardCharsets.UTF_8));
                            var saida =
                                    new PrintWriter(
                                            new OutputStreamWriter(
                                                    conexao.getOutputStream(),
                                                    StandardCharsets.UTF_8),
                                            true);
                            saida.print("220 localhost SMTP de teste\r\n");
                            saida.flush();
                            var mensagem = new StringBuilder();
                            String linha;
                            while ((linha = entrada.readLine()) != null) {
                                if (linha.startsWith("EHLO") || linha.startsWith("HELO"))
                                    saida.print("250-localhost\r\n250 8BITMIME\r\n");
                                else if (linha.equals("DATA")) {
                                    saida.print("354 envie a mensagem\r\n");
                                    saida.flush();
                                    while ((linha = entrada.readLine()) != null
                                            && !linha.equals("."))
                                        mensagem.append(
                                                        linha.startsWith("..")
                                                                ? linha.substring(1)
                                                                : linha)
                                                .append("\r\n");
                                    saida.print("250 recebida\r\n");
                                } else if (linha.equals("QUIT")) {
                                    saida.print("221 encerrado\r\n");
                                    saida.flush();
                                    break;
                                } else saida.print("250 ok\r\n");
                                saida.flush();
                            }
                            return mensagem.toString();
                        }
                    });
            String token = "A".repeat(43);
            var envio =
                    new EnvioRecuperacaoSmtp(
                            "127.0.0.1",
                            servidor.getLocalPort(),
                            "",
                            "",
                            false,
                            "naoresponda@juppi.invalid",
                            "https://juppi.invalid/redefinir-senha");
            envio.enviar("atleta@juppi.invalid", token);
            var mime =
                    new MimeMessage(
                            Session.getInstance(new Properties()),
                            new ByteArrayInputStream(
                                    recebido.get(10, TimeUnit.SECONDS)
                                            .getBytes(StandardCharsets.UTF_8)));
            assertTrue(
                    mime.getContent()
                            .toString()
                            .contains("https://juppi.invalid/redefinir-senha?token=" + token));
            assertEquals("atleta@juppi.invalid", mime.getAllRecipients()[0].toString());
        }
    }

    @Test
    void recusaLinkDeRecuperacaoInseguroForaDoComputadorLocal() {
        assertThrows(
                IllegalArgumentException.class,
                () ->
                        new EnvioRecuperacaoSmtp(
                                "", 587, "", "", true, "", "http://exemplo.com/redefinir"));
    }
}
