package com.stellarcrm.backend.repository;

import com.stellarcrm.backend.entity.Deal;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DealRepository extends JpaRepository<Deal, Long> {
}