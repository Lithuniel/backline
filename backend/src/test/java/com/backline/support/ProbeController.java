package com.backline.support;

import com.backline.common.security.CurrentUser;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import java.util.Map;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class ProbeController {

    private final CurrentUser currentUser;

    public ProbeController(CurrentUser currentUser) {
        this.currentUser = currentUser;
    }

    public record Body(@NotBlank String name) {
    }

    @PostMapping("/probe")
    public ResponseEntity<Void> probe(@Valid @RequestBody Body body) {
        return ResponseEntity.ok().build();
    }

    @GetMapping("/api/v1/probe/me")
    public Map<String, String> me() {
        return Map.of("userId", currentUser.id().toString());
    }
}