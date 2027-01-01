package com.backline.account;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.after;
import static org.mockito.Mockito.timeout;
import static org.mockito.Mockito.verify;

import com.backline.account.service.AccountMailer;
import com.backline.account.service.PasswordResetService;
import com.backline.support.AbstractMySqlIntegrationTest;
import com.backline.support.AuthTestSupport;
import java.util.UUID;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.ApplicationContext;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

class PasswordResetEmailVariantTest extends AbstractMySqlIntegrationTest {

    @Autowired
    private ApplicationContext context;

    @Autowired
    private PasswordResetService passwordReset;

    @MockitoBean
    private AccountMailer mailer;

    @Test
    @DisplayName("It ignores the email written with other accents")
    void testAccentVariant() {
        String domain = "@" + UUID.randomUUID() + ".test";
        AuthTestSupport.createUser(context, "jorge" + domain);

        passwordReset.forgot("jórge" + domain);
        verify(mailer, after(1000).never()).sendPasswordReset(any(), any());

        passwordReset.forgot("JORGE" + domain);
        verify(mailer, timeout(5000)).sendPasswordReset(eq("jorge" + domain), any());
    }
}
