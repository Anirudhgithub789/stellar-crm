package com.stellarcrm.backend.service;

import com.stellarcrm.backend.entity.Lead;
import com.stellarcrm.backend.repository.LeadRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class LeadServiceImpl implements LeadService {

    @Autowired
    private LeadRepository leadRepository;

    @Override
    public Lead addLead(Lead lead) {
        return leadRepository.save(lead);
    }

    @Override
    public List<Lead> getAllLeads() {
        return leadRepository.findAll();
    }

    @Override
    public Optional<Lead> getLeadById(Long id) {
        return leadRepository.findById(id);
    }

    @Override
    public Lead updateLead(Long id, Lead lead) {
        lead.setId(id);
        return leadRepository.save(lead);
    }

    @Override
    public void deleteLead(Long id) {
        leadRepository.deleteById(id);
    }
}