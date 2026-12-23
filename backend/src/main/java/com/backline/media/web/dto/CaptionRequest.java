package com.backline.media.web.dto;

import jakarta.validation.constraints.Size;

public record CaptionRequest(@Size(max = 255) String caption) {}
