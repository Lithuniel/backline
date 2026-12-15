package com.backline.equipment.domain;

import java.util.Map;
import java.util.Set;

public final class OwnershipTransitions {

    private static final Map<OwnershipStatus, Set<OwnershipStatus>> MANUAL = Map.of(
            OwnershipStatus.OWNED, Set.of(OwnershipStatus.STOLEN, OwnershipStatus.LOST),
            OwnershipStatus.STOLEN, Set.of(OwnershipStatus.OWNED),
            OwnershipStatus.LOST, Set.of(OwnershipStatus.OWNED));

    private OwnershipTransitions() {
    }

    public static boolean isManualChangeAllowed(OwnershipStatus from, OwnershipStatus to) {
        return MANUAL.getOrDefault(from, Set.of()).contains(to);
    }
}