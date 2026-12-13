package com.backline.account.service;

import java.util.UUID;

public record IssuedRefreshToken(UUID userId, String value) {
}