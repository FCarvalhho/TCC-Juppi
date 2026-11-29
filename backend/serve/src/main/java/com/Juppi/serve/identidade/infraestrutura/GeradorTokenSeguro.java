package com.Juppi.serve.identidade.infraestrutura;

import com.Juppi.serve.identidade.dominio.GeradorToken;

import org.springframework.stereotype.Component;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.HexFormat;

@Component
public class GeradorTokenSeguro implements GeradorToken {
    private final SecureRandom aleatorio = new SecureRandom();

    @Override
    public String gerar() {
        byte[] bytes = new byte[32];
        aleatorio.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    @Override
    public String hash(String token) {
        try {
            return HexFormat.of()
                    .formatHex(
                            MessageDigest.getInstance("SHA-256")
                                    .digest(token.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException erro) {
            throw new IllegalStateException("SHA-256 indisponível.", erro);
        }
    }

    @Override
    public boolean formatoValido(String token) {
        return token != null && token.matches("[A-Za-z0-9_-]{43}");
    }
}
