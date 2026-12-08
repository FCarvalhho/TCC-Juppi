package com.Juppi.serve.identidade.infraestrutura;

import com.Juppi.serve.identidade.dominio.EnviarRecuperacaoSenha;

import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSenderImpl;

import java.net.URI;
import java.util.Properties;

public final class EnvioRecuperacaoSmtp implements EnviarRecuperacaoSenha {
    private final JavaMailSenderImpl smtp;
    private final String remetente;
    private final String formulario;

    public EnvioRecuperacaoSmtp(
            String host,
            int porta,
            String usuario,
            String senha,
            boolean tls,
            String remetente,
            String formulario) {
        this.remetente = remetente;
        this.formulario = formulario;
        var uri = URI.create(formulario);
        if (uri.getHost() == null
                || uri.getRawQuery() != null
                || uri.getRawFragment() != null
                || !("https".equals(uri.getScheme())
                        || ("http".equals(uri.getScheme())
                                && ("localhost".equals(uri.getHost())
                                        || "127.0.0.1".equals(uri.getHost())))))
            throw new IllegalArgumentException(
                    "Configure URL segura do formulário de redefinição.");
        smtp = new JavaMailSenderImpl();
        smtp.setHost(host);
        smtp.setPort(porta);
        smtp.setUsername(usuario);
        smtp.setPassword(senha);
        var propriedades = new Properties();
        propriedades.setProperty("mail.smtp.auth", Boolean.toString(!usuario.isBlank()));
        propriedades.setProperty("mail.smtp.starttls.enable", Boolean.toString(tls));
        propriedades.setProperty("mail.smtp.starttls.required", Boolean.toString(tls));
        propriedades.setProperty("mail.smtp.connectiontimeout", "5000");
        propriedades.setProperty("mail.smtp.timeout", "5000");
        propriedades.setProperty("mail.smtp.writetimeout", "5000");
        propriedades.setProperty("mail.debug", "false");
        smtp.setJavaMailProperties(propriedades);
    }

    @Override
    public void enviar(String destinatario, String token) {
        if (smtp.getHost() == null || smtp.getHost().isBlank() || remetente.isBlank())
            throw new IllegalStateException("Envio de recuperação não configurado.");
        var mensagem = new SimpleMailMessage();
        mensagem.setFrom(remetente);
        mensagem.setTo(destinatario);
        mensagem.setSubject("Redefinição de senha do Juppi");
        mensagem.setText(
                "Para definir uma nova senha, acesse: "
                        + formulario
                        + "?token="
                        + token
                        + "\nSe você não solicitou, ignore esta mensagem.");
        smtp.send(mensagem);
    }
}
