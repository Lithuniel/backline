package com.backline.equipment.web.dto;

import com.backline.equipment.domain.FinishType;
import com.backline.equipment.domain.Handedness;
import com.backline.equipment.domain.StringInstrumentDetails;

public record StringDetailsResponse(
        Integer numberOfStrings, Handedness handedness, FinishType finishType, String finishNotes) {

    public static StringDetailsResponse from(StringInstrumentDetails details) {
        return new StringDetailsResponse(
                details.getNumberOfStrings() == null
                        ? null
                        : details.getNumberOfStrings().intValue(),
                details.getHandedness(),
                details.getFinishType(),
                details.getFinishNotes());
    }
}
