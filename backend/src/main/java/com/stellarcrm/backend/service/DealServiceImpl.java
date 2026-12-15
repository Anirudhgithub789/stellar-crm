package com.stellarcrm.backend.service;

import com.stellarcrm.backend.entity.Deal;
import com.stellarcrm.backend.repository.DealRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class DealServiceImpl implements DealService {

    @Autowired
    private DealRepository dealRepository;

    @Override
    public Deal addDeal(Deal deal) {
        return dealRepository.save(deal);
    }

    @Override
    public List<Deal> getAllDeals() {
        return dealRepository.findAll();
    }

    @Override
    public Optional<Deal> getDealById(Long id) {
        return dealRepository.findById(id);
    }

    @Override
    public Deal updateDeal(Long id, Deal deal) {
        deal.setId(id);
        return dealRepository.save(deal);
    }

    @Override
    public void deleteDeal(Long id) {
        dealRepository.deleteById(id);
    }
}