package com.stellarcrm.backend.service;

import com.stellarcrm.backend.entity.Customer;
import com.stellarcrm.backend.exception.ResourceNotFoundException;
import com.stellarcrm.backend.repository.CustomerRepository;
import org.springframework.stereotype.Service;

import java.util.List;

import static com.stellarcrm.backend.service.References.require;
import static com.stellarcrm.backend.service.References.trimToNull;

@Service
public class CustomerServiceImpl implements CustomerService {

    private final CustomerRepository customerRepository;
    private final References references;

    public CustomerServiceImpl(CustomerRepository customerRepository, References references) {
        this.customerRepository = customerRepository;
        this.references = references;
    }

    @Override
    public Customer addCustomer(Customer customer) {
        Customer entity = new Customer();
        apply(entity, customer);
        return customerRepository.save(entity);
    }

    @Override
    public List<Customer> getAllCustomers() {
        return customerRepository.findAll();
    }

    @Override
    public Customer getCustomerById(Long id) {
        return customerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Customer " + id + " was not found"));
    }

    @Override
    public Customer updateCustomer(Long id, Customer customer) {
        Customer entity = getCustomerById(id);
        apply(entity, customer);
        return customerRepository.save(entity);
    }

    @Override
    public void deleteCustomer(Long id) {
        customerRepository.delete(getCustomerById(id));
        customerRepository.flush();
    }

    private void apply(Customer target, Customer src) {
        target.setCustomerName(require(src.getCustomerName(), "Customer name"));
        target.setCompany(require(src.getCompany(), "Company"));
        target.setEmail(require(src.getEmail(), "Email"));
        target.setPhone(require(src.getPhone(), "Phone"));
        target.setCity(require(src.getCity(), "City"));
        // Older databases keep "address" as NOT NULL, so store an empty string rather than null.
        String address = trimToNull(src.getAddress());
        target.setAddress(address == null ? "" : address);
        target.setStatus(require(src.getStatus(), "Status"));
        target.setNotes(trimToNull(src.getNotes()));
        target.setAssignedEmployee(references.employee(src.getAssignedEmployee(), false));
    }
}
