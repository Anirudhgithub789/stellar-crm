package com.stellarcrm.backend.config;

import com.stellarcrm.backend.entity.Role;
import com.stellarcrm.backend.repository.RoleRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

/** Makes sure the standard roles exist so users can be registered. */
@Component
public class DataSeeder implements CommandLineRunner {

    public static final String ADMIN = "ADMIN";
    public static final String MANAGER = "MANAGER";
    public static final String SALES_REP = "SALES_REP";

    private final RoleRepository roleRepository;

    public DataSeeder(RoleRepository roleRepository) {
        this.roleRepository = roleRepository;
    }

    @Override
    public void run(String... args) {
        for (String name : new String[]{ADMIN, MANAGER, SALES_REP}) {
            if (roleRepository.findByRoleName(name).isEmpty()) {
                roleRepository.save(new Role(null, name));
            }
        }
    }
}
