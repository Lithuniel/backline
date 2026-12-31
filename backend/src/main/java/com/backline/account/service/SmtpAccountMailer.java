package com.backline.account.service;

import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import java.nio.charset.StandardCharsets;
import org.springframework.mail.MailPreparationException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;

public class SmtpAccountMailer implements AccountMailer {

    static final String RESET_PATH = "/reset-password#token=";

    // Click tracking would rewrite the link and send its token through a third party.
    private static final String TRACK_CLICK_HEADER = "X-Mailjet-TrackClick";
    private static final String TRACK_OPEN_HEADER = "X-Mailjet-TrackOpen";
    private static final String DISABLED = "0";

    private final JavaMailSender sender;
    private final PasswordResetProperties properties;
    private final String from;

    public SmtpAccountMailer(JavaMailSender sender, PasswordResetProperties properties, String from) {
        this.sender = sender;
        this.properties = properties;
        this.from = from;
    }

    @Override
    public void sendPasswordReset(String email, String token) {
        send(email, "Cambia tu contraseña de Backline", """
                Hola:

                Has pedido cambiar la contraseña de tu cuenta de Backline. Hazlo desde este enlace:

                %s

                El enlace caduca en %d minutos y solo sirve una vez.

                Si no lo has pedido tú, ignora este correo. Tu contraseña no cambia.
                """.formatted(
                        properties.publicUrl() + RESET_PATH + token,
                        properties.tokenTtl().toMinutes()));
    }

    @Override
    public void sendPasswordChanged(String email) {
        send(email, "Tu contraseña de Backline ha cambiado", """
                Hola:

                La contraseña de tu cuenta de Backline acaba de cambiar. Las sesiones abiertas se cierran en unos minutos.

                Si no has sido tú, pide una contraseña nueva cuanto antes desde %s
                """.formatted(
                        properties.publicUrl() + "/forgot-password"));
    }

    private void send(String email, String subject, String text) {
        MimeMessage message = sender.createMimeMessage();
        try {
            MimeMessageHelper helper = new MimeMessageHelper(message, StandardCharsets.UTF_8.name());
            helper.setFrom(from);
            helper.setTo(email);
            helper.setSubject(subject);
            helper.setText(text);
            message.setHeader(TRACK_CLICK_HEADER, DISABLED);
            message.setHeader(TRACK_OPEN_HEADER, DISABLED);
        } catch (MessagingException ex) {
            throw new MailPreparationException(ex);
        }
        sender.send(message);
    }
}
