package com.stellarcrm.backend.service;

import com.stellarcrm.backend.entity.Lead;

import java.util.List;
import java.util.Optional;

public interface LeadService {

    Lead addLead(Lead lead);

    List<Lead> getAllLeads();

    Optional<Lead> getLeadById(Long id);

    Lead updateLead(Long id, Lead lead);

    void deleteLead(Long id);
}