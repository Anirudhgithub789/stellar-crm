package com.stellarcrm.backend.service;

import com.stellarcrm.backend.entity.Lead;
import com.stellarcrm.backend.exception.ResourceNotFoundException;
import com.stellarcrm.backend.repository.LeadRepository;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.List;

import static com.stellarcrm.backend.service.References.require;
import static com.stellarcrm.backend.service.References.trimToNull;

@Service
public class LeadServiceImpl implements LeadService {

    private final LeadRepository leadRepository;
    private final References references;

    public LeadServiceImpl(LeadRepository leadRepository, References references) {
        this.leadRepository = leadRepository;
        this.references = references;
    }

    @Override
    public Lead addLead(Lead lead) {
        Lead entity = new Lead();
        apply(entity, lead);
        return leadRepository.save(entity);
    }

    @Override
    public List<Lead> getAllLeads() {
        return leadRepository.findAll();
    }

    @Override
    public Lead getLeadById(Long id) {
        return leadRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Lead " + id + " was not found"));
    }

    @Override
    public Lead updateLead(Long id, Lead lead) {
        Lead entity = getLeadById(id);
        apply(entity, lead);
        return leadRepository.save(entity);
    }

    @Override
    public void deleteLead(Long id) {
        leadRepository.delete(getLeadById(id));
        leadRepository.flush();
    }

    private void apply(Lead target, Lead src) {
        target.setLeadName(require(src.getLeadName(), "Lead name"));
        target.setCompany(require(src.getCompany(), "Company"));
        target.setEmail(require(src.getEmail(), "Email"));
        target.setPhone(require(src.getPhone(), "Phone"));
        target.setSource(require(src.getSource(), "Source"));
        target.setStatus(require(src.getStatus(), "Status"));
        String priority = trimToNull(src.getPriority());
        target.setPriority(priority == null ? "Medium" : priority);
        BigDecimal value = src.getExpectedRevenue();
        target.setExpectedRevenue(value == null || value.signum() < 0 ? BigDecimal.ZERO : value);
        target.setAssignedEmployee(references.employee(src.getAssignedEmployee(), false));
    }
}
