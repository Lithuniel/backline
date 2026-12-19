package com.backline.equipment.web;

import com.backline.common.security.CurrentUser;
import com.backline.equipment.service.BrandSuggestionService;
import jakarta.validation.constraints.Size;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/brands")
public class BrandController {

    private final BrandSuggestionService suggestions;
    private final CurrentUser currentUser;

    public BrandController(BrandSuggestionService suggestions, CurrentUser currentUser) {
        this.suggestions = suggestions;
        this.currentUser = currentUser;
    }

    @GetMapping("/suggestions")
    public List<String> suggestions(@RequestParam(name = "q") @Size(max = 100) String q) {
        return suggestions.suggest(currentUser.id(), q);
    }
}
