package com.backline.account.service;

import com.backline.account.domain.AppUser;
import com.backline.account.repository.AppUserRepository;
import com.backline.account.service.exception.DemoNotAvailableException;
import com.backline.common.security.AccessTokenIssuer;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.UUID;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class DemoAccountService {

    static final String EMAIL = "demo@backline.invalid";

    private static final String DISPLAY_NAME = "Demo";
    private static final int PASSWORD_BYTES = 32;

    private final AppUserRepository users;
    private final PasswordEncoder passwordEncoder;
    private final AccessTokenIssuer accessTokens;
    private final DemoProperties properties;
    private final SecureRandom random = new SecureRandom();

    public DemoAccountService(
            AppUserRepository users,
            PasswordEncoder passwordEncoder,
            AccessTokenIssuer accessTokens,
            DemoProperties properties) {
        this.users = users;
        this.passwordEncoder = passwordEncoder;
        this.accessTokens = accessTokens;
        this.properties = properties;
    }

    @Transactional(readOnly = true)
    public DemoSession startSession() {
        if (!properties.enabled()) {
            throw new DemoNotAvailableException();
        }
        AppUser user = users.findByEmail(EMAIL)
                .filter(found -> found.getEmail().equals(EMAIL))
                .orElseThrow(DemoNotAvailableException::new);
        String token = accessTokens.issueReadOnly(user.getId(), properties.sessionTtl());
        return new DemoSession(token, properties.sessionTtl().toSeconds());
    }

    @Transactional
    public UUID ensureAccount() {
        AppUser user = users.findByEmail(EMAIL).orElseGet(this::createAccount);
        if (!user.getEmail().equals(EMAIL)) {
            throw new IllegalStateException("Another account uses an equivalent of the demo email");
        }
        return user.getId();
    }

    private AppUser createAccount() {
        byte[] password = new byte[PASSWORD_BYTES];
        random.nextBytes(password);
        String hash =
                passwordEncoder.encode(Base64.getUrlEncoder().withoutPadding().encodeToString(password));
        return users.saveAndFlush(new AppUser(EMAIL, hash, DISPLAY_NAME));
    }
}
