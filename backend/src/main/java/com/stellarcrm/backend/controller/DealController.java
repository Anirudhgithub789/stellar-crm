package com.stellarcrm.backend.controller;

import com.stellarcrm.backend.entity.Deal;
import com.stellarcrm.backend.service.DealService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Optional;

@RestController
@RequestMapping("/api/deals")
@CrossOrigin(origins = "*")
public class DealController {

    @Autowired
    private DealService dealService;

    @PostMapping
    public Deal addDeal(@RequestBody Deal deal) {
        return dealService.addDeal(deal);
    }

    @GetMapping
    public List<Deal> getAllDeals() {
        return dealService.getAllDeals();
    }

    @GetMapping("/{id}")
    public Optional<Deal> getDealById(@PathVariable Long id) {
        return dealService.getDealById(id);
    }

    @PutMapping("/{id}")
    public Deal updateDeal(@PathVariable Long id,
                           @RequestBody Deal deal) {
        return dealService.updateDeal(id, deal);
    }

    @DeleteMapping("/{id}")
    public String deleteDeal(@PathVariable Long id) {
        dealService.deleteDeal(id);
        return "Deal deleted successfully";
    }
}