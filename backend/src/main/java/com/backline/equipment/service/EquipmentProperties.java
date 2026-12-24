package com.backline.equipment.service;

import jakarta.validation.constraints.Min;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

@Validated
@ConfigurationProperties("backline.equipment")
public record EquipmentProperties(@Min(1) int maxPerUser) {}
