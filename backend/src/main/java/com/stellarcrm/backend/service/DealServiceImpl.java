package com.stellarcrm.backend.service;

import com.stellarcrm.backend.entity.Deal;
import com.stellarcrm.backend.exception.BadRequestException;
import com.stellarcrm.backend.exception.ResourceNotFoundException;
import com.stellarcrm.backend.repository.DealRepository;
import org.springframework.stereotype.Service;

import java.util.List;

import static com.stellarcrm.backend.service.References.require;

@Service
public class DealServiceImpl implements DealService {

    private final DealRepository dealRepository;
    private final References references;

    public DealServiceImpl(DealRepository dealRepository, References references) {
        this.dealRepository = dealRepository;
        this.references = references;
    }

    @Override
    public Deal addDeal(Deal deal) {
        Deal entity = new Deal();
        apply(entity, deal);
        return dealRepository.save(entity);
    }

    @Override
    public List<Deal> getAllDeals() {
        return dealRepository.findAll();
    }

    @Override
    public Deal getDealById(Long id) {
        return dealRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Deal " + id + " was not found"));
    }

    @Override
    public Deal updateDeal(Long id, Deal deal) {
        Deal entity = getDealById(id);
        apply(entity, deal);
        return dealRepository.save(entity);
    }

    @Override
    public void deleteDeal(Long id) {
        dealRepository.delete(getDealById(id));
        dealRepository.flush();
    }

    private void apply(Deal target, Deal src) {
        target.setDealName(require(src.getDealName(), "Deal name"));
        target.setCustomer(references.customer(src.getCustomer()));
        target.setAmount(require(src.getAmount(), "Amount"));
        if (target.getAmount().signum() < 0) throw new BadRequestException("Amount cannot be negative");
        target.setStage(require(src.getStage(), "Stage"));
        target.setExpectedClosingDate(require(src.getExpectedClosingDate(), "Expected closing date"));
        target.setAssignedEmployee(references.employee(src.getAssignedEmployee(), true));
        String status = src.getStatus();
        target.setStatus(status == null || status.isBlank() ? target.getStage() : status.trim());
        Integer p = src.getProbability();
        target.setProbability(p == null ? 50 : Math.max(0, Math.min(100, p)));
    }
}
