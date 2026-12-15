package com.stellarcrm.backend.service;

import com.stellarcrm.backend.entity.Customer;
import com.stellarcrm.backend.entity.User;
import com.stellarcrm.backend.exception.BadRequestException;
import com.stellarcrm.backend.repository.CustomerRepository;
import com.stellarcrm.backend.repository.UserRepository;
import org.springframework.stereotype.Component;

/** Turns the {"id": n} references sent by the frontend into real database records. */
@Component
public class References {

    private final UserRepository userRepository;
    private final CustomerRepository customerRepository;

    public References(UserRepository userRepository, CustomerRepository customerRepository) {
        this.userRepository = userRepository;
        this.customerRepository = customerRepository;
    }

    public User employee(User ref, boolean required) {
        if (ref == null || ref.getId() == null) {
            if (required) throw new BadRequestException("Please choose an assigned employee");
            return null;
        }
        return userRepository.findById(ref.getId())
                .orElseThrow(() -> new BadRequestException("The selected employee no longer exists"));
    }

    public Customer customer(Customer ref) {
        if (ref == null || ref.getId() == null) throw new BadRequestException("Please choose a customer");
        return customerRepository.findById(ref.getId())
                .orElseThrow(() -> new BadRequestException("The selected customer no longer exists"));
    }

    public static String require(String value, String label) {
        if (value == null || value.isBlank()) throw new BadRequestException(label + " is required");
        return value.trim();
    }

    public static <T> T require(T value, String label) {
        if (value == null) throw new BadRequestException(label + " is required");
        return value;
    }

    public static String trimToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
