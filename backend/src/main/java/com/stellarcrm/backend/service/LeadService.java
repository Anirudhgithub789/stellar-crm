package com.stellarcrm.backend.service;

import com.stellarcrm.backend.entity.Lead;

import java.util.List;

public interface LeadService {

    Lead addLead(Lead lead);

    List<Lead> getAllLeads();

    Lead getLeadById(Long id);

    Lead updateLead(Long id, Lead lead);

    void deleteLead(Long id);
}
