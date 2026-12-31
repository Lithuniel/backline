package com.backline.account.repository;

import com.backline.account.domain.TokenPurpose;
import com.backline.account.domain.UserToken;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

public interface UserTokenRepository extends JpaRepository<UserToken, UUID> {

    Optional<UserToken> findByTokenHashAndPurpose(String tokenHash, TokenPurpose purpose);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("update UserToken t set t.usedAt = :now where t.id = :id and t.usedAt is null")
    int useIfUnused(UUID id, Instant now);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
            update UserToken t set t.usedAt = :now
            where t.userId = :userId and t.purpose = :purpose and t.usedAt is null
            """)
    int invalidateAll(UUID userId, TokenPurpose purpose, Instant now);
}
