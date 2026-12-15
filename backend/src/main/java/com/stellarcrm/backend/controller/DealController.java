package com.stellarcrm.backend.controller;

import com.stellarcrm.backend.entity.Deal;
import com.stellarcrm.backend.service.DealService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/deals")
public class DealController {

    private final DealService dealService;

    public DealController(DealService dealService) {
        this.dealService = dealService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Deal addDeal(@RequestBody Deal deal) {
        return dealService.addDeal(deal);
    }

    @GetMapping
    public List<Deal> getAllDeals() {
        return dealService.getAllDeals();
    }

    @GetMapping("/{id}")
    public Deal getDealById(@PathVariable Long id) {
        return dealService.getDealById(id);
    }

    @PutMapping("/{id}")
    public Deal updateDeal(@PathVariable Long id, @RequestBody Deal deal) {
        return dealService.updateDeal(id, deal);
    }

    @DeleteMapping("/{id}")
    public Map<String, String> deleteDeal(@PathVariable Long id) {
        dealService.deleteDeal(id);
        return Map.of("message", "Deal deleted successfully");
    }
}
