package com.backline.equipment.service;

import com.backline.equipment.domain.FinishType;
import com.backline.equipment.domain.Handedness;

public record StringDetailsData(
        Integer numberOfStrings,
        Handedness handedness,
        FinishType finishType,
        String finishNotes) {
}