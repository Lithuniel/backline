package com.backline.dashboard.web;

import com.backline.common.money.CurrencyCode;
import com.backline.common.security.CurrentUser;
import com.backline.dashboard.service.DashboardService;
import com.backline.dashboard.web.dto.DashboardResponse;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/dashboard")
public class DashboardController {

    private final DashboardService service;
    private final CurrentUser currentUser;

    public DashboardController(DashboardService service, CurrentUser currentUser) {
        this.service = service;
        this.currentUser = currentUser;
    }

    @GetMapping
    public DashboardResponse get(@RequestParam(name = "currency", defaultValue = "EUR") CurrencyCode currency) {
        return DashboardResponse.from(service.paid(currentUser.id(), currency));
    }
}
