package com.backline.common.validation;

import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;
import java.time.LocalDate;

public class NotBeforeYearValidator implements ConstraintValidator<NotBeforeYear, LocalDate> {

    private int minYear;

    @Override
    public void initialize(NotBeforeYear annotation) {
        this.minYear = annotation.value();
    }

    @Override
    public boolean isValid(LocalDate value, ConstraintValidatorContext context) {
        return value == null || value.getYear() >= minYear;
    }
}
