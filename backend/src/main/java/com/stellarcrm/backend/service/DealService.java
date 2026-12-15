package com.stellarcrm.backend.service;

import com.stellarcrm.backend.entity.Deal;

import java.util.List;

public interface DealService {

    Deal addDeal(Deal deal);

    List<Deal> getAllDeals();

    Deal getDealById(Long id);

    Deal updateDeal(Long id, Deal deal);

    void deleteDeal(Long id);
}
