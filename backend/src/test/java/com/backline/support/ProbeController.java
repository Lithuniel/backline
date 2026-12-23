package com.backline.support;

import com.backline.common.security.CurrentUser;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.NotBlank;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.ResponseEntity;
import org.springframework.orm.ObjectOptimisticLockingFailureException;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;


@RestController
public class ProbeController {

    private final CurrentUser currentUser;

    public ProbeController(CurrentUser currentUser) {
        this.currentUser = currentUser;
    }

    public record Body(@NotBlank String name) {}

    @PostMapping("/probe")
    public ResponseEntity<Void> probe(@Valid @RequestBody Body body) {
        return ResponseEntity.ok().build();
    }

    @GetMapping("/api/v1/probe/me")
    public Map<String, String> me() {
        return Map.of("userId", currentUser.id().toString());
    }

    @GetMapping("/probe/items/{id}")
    public Map<String, String> item(@PathVariable("id") UUID id) {
        return Map.of("id", id.toString());
    }

    @GetMapping("/probe/page")
    public Map<String, Integer> page(@RequestParam("size") @Max(100) int size) {
        return Map.of("size", size);
    }

    @PostMapping("/probe/upload")
    public ResponseEntity<Void> upload() {
        throw new MaxUploadSizeExceededException(10_485_760L);
    }

    @PostMapping("/probe/conflict")
    public ResponseEntity<Void> conflict() {
        throw new ObjectOptimisticLockingFailureException(Object.class, "probe");
    }
}
