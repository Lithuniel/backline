package com.backline.account.repository;

import com.backline.account.domain.RegistrationToken;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

public interface RegistrationTokenRepository extends JpaRepository<RegistrationToken, UUID> {

    Optional<RegistrationToken> findByTokenHash(String tokenHash);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("delete from RegistrationToken t where t.email = :email")
    int deleteAllForEmail(String email);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("delete from RegistrationToken t where t.expiresAt <= :now")
    int deleteExpired(Instant now);
}
