package com.Juppi.serve.identidade.infraestrutura;

import com.Juppi.serve.identidade.dominio.CifradorSenha;

import org.springframework.security.crypto.argon2.Argon2PasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
public class CifradorArgon2 implements CifradorSenha {
    private final PasswordEncoder codificador = new Argon2PasswordEncoder(16, 32, 1, 65536, 3);

    @Override
    public String codificar(String senha) {
        return codificador.encode(senha);
    }

    @Override
    public boolean confere(String senha, String hash) {
        return codificador.matches(senha, hash);
    }
}
