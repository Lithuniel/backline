package com.backline.equipment.web.dto;

import com.backline.common.validation.Texts;
import com.backline.equipment.domain.FinishType;
import com.backline.equipment.domain.Handedness;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;

public record StringDetailsRequest(
        @Min(1) @Max(12) Integer numberOfStrings,
        Handedness handedness,
        FinishType finishType,
        @Size(max = 255) String finishNotes) {

    public StringDetailsRequest {
        finishNotes = Texts.normalize(finishNotes);
    }
}
