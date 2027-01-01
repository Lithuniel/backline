package com.backline.account.service;

import com.backline.account.domain.AppUser;
import com.backline.account.domain.RegistrationToken;
import com.backline.account.repository.AppUserRepository;
import com.backline.account.repository.RegistrationTokenRepository;
import com.backline.account.service.exception.InvalidTokenException;
import java.time.Clock;
import java.time.Instant;
import java.util.Optional;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.support.TransactionTemplate;

@Slf4j
@Service
public class RegistrationService {

    private static final String REGISTER_KEY = "register";

    private final AppUserRepository users;
    private final RegistrationTokenRepository tokens;
    private final PasswordEncoder passwordEncoder;
    private final AuthService auth;
    private final AccountMailer mailer;
    private final BackgroundMail background;
    private final RegistrationProperties properties;
    private final Clock clock;
    private final TransactionTemplate transaction;
    private final AttemptLimiter registerLimiter;
    private final AttemptLimiter registerEmailLimiter;
    private final AttemptLimiter registerMailLimiter;

    public RegistrationService(
            AppUserRepository users,
            RegistrationTokenRepository tokens,
            PasswordEncoder passwordEncoder,
            AuthService auth,
            AccountMailer mailer,
            BackgroundMail background,
            RegistrationProperties properties,
            Clock clock,
            PlatformTransactionManager transactionManager,
            AttemptLimiter registerLimiter,
            AttemptLimiter registerEmailLimiter,
            AttemptLimiter registerMailLimiter) {
        this.users = users;
        this.tokens = tokens;
        this.passwordEncoder = passwordEncoder;
        this.auth = auth;
        this.mailer = mailer;
        this.background = background;
        this.properties = properties;
        this.clock = clock;
        this.transaction = new TransactionTemplate(transactionManager);
        this.transaction.setIsolationLevel(TransactionDefinition.ISOLATION_READ_COMMITTED);
        this.registerLimiter = registerLimiter;
        this.registerEmailLimiter = registerEmailLimiter;
        this.registerMailLimiter = registerMailLimiter;
    }

    public void request(String email) {
        String normalized = AuthService.normalize(email);
        registerEmailLimiter.acquire(normalized);
        registerLimiter.acquire(REGISTER_KEY);
        registerMailLimiter.acquire(REGISTER_KEY);
        background.run(() -> sendEmail(normalized));
    }

    public AuthTokens confirm(String token, String password, String displayName) {
        try {
            return transaction.execute(status -> createAccount(token, password, displayName));
        } catch (DataIntegrityViolationException ex) {
            throw new InvalidTokenException();
        }
    }

    private void sendEmail(String email) {
        if (email.equals(DemoAccountService.EMAIL)) {
            return;
        }
        Optional<AppUser> existing = users.findByEmail(email);
        if (existing.isEmpty()) {
            mailer.sendRegistration(email, issueToken(email));
        } else if (existing.get().getEmail().equals(email)) {
            mailer.sendAlreadyRegistered(email);
        } else {
            log.warn("Registration email not sent: an equivalent address already has an account");
        }
    }

    private String issueToken(String email) {
        String value = SecretTokens.generate();
        tokens.save(new RegistrationToken(
                email, SecretTokens.hash(value), Instant.now(clock).plus(properties.tokenTtl())));
        return value;
    }

    private AuthTokens createAccount(String token, String password, String displayName) {
        String email = tokens.findByTokenHash(SecretTokens.hash(token))
                .filter(found -> !found.isExpired(Instant.now(clock)))
                .map(RegistrationToken::getEmail)
                .orElseThrow(InvalidTokenException::new);
        AppUser user = users.saveAndFlush(new AppUser(email, passwordEncoder.encode(password), displayName.strip()));
        tokens.deleteAllForEmail(email);
        log.info("Account created for user {}", user.getId());
        return auth.openSession(user.getId());
    }
}
