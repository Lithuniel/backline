package com.backline.support;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class ProbeController {

    public record Body(@NotBlank String name) {
    }

    @PostMapping("/probe")
    public ResponseEntity<Void> probe(@Valid @RequestBody Body body) {
        return ResponseEntity.ok().build();
    }
}
