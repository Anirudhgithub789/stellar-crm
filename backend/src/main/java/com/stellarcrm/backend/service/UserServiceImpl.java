package com.stellarcrm.backend.service;

import com.stellarcrm.backend.config.DataSeeder;
import com.stellarcrm.backend.entity.Role;
import com.stellarcrm.backend.entity.User;
import com.stellarcrm.backend.exception.BadRequestException;
import com.stellarcrm.backend.exception.ResourceNotFoundException;
import com.stellarcrm.backend.repository.RoleRepository;
import com.stellarcrm.backend.repository.UserRepository;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Objects;

import static com.stellarcrm.backend.service.References.require;
import static com.stellarcrm.backend.service.References.trimToNull;

@Service
public class UserServiceImpl implements UserService {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;

    public UserServiceImpl(UserRepository userRepository, RoleRepository roleRepository,
                           PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public User createUser(User user) {
        Role role = resolveRole(user.getRole());
        checkMayGrant(role);
        return insert(user, role);
    }

    /** Saves a new account with the given role. Used directly by self-registration. */
    User insert(User user, Role role) {
        User entity = new User();
        applyProfile(entity, user, null);
        String password = user.getPassword();
        if (password == null || password.length() < 8) {
            throw new BadRequestException("Password must be at least 8 characters");
        }
        entity.setPassword(passwordEncoder.encode(password));
        entity.setRole(role);
        entity.setActive(user.getActive() == null || user.getActive());
        return userRepository.save(entity);
    }

    @Override
    public List<User> getAllUsers() {
        return userRepository.findAll();
    }

    @Override
    public User getUserById(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Employee " + id + " was not found"));
    }

    @Override
    public User updateUser(Long id, User user) {
        User entity = getUserById(id);
        boolean self = entity.getEmail().equalsIgnoreCase(currentEmail());
        applyProfile(entity, user, id);
        if (user.getRole() != null) {
            Role role = resolveRole(user.getRole());
            if (!Objects.equals(role.getId(), entity.getRole().getId())) {
                if (self) throw new BadRequestException("You cannot change your own access level");
                checkMayGrant(role);
                checkMayGrant(entity.getRole());
                entity.setRole(role);
            }
        }
        if (user.getActive() != null) {
            if (self && !user.getActive()) throw new BadRequestException("You cannot deactivate your own account");
            entity.setActive(user.getActive());
        }
        return userRepository.save(entity);
    }

    @Override
    public void deleteUser(Long id, String currentUserEmail) {
        User entity = getUserById(id);
        if (entity.getEmail().equalsIgnoreCase(currentUserEmail)) {
            throw new BadRequestException("You cannot delete your own account");
        }
        checkMayGrant(entity.getRole());
        userRepository.delete(entity);
        userRepository.flush();
    }

    /** Copies name, email, phone, job title and department, checking email/phone are not taken. */
    void applyProfile(User target, User src, Long selfId) {
        String email = require(src.getEmail(), "Email").toLowerCase();
        String phone = require(src.getPhone(), "Phone");
        userRepository.findByEmail(email).filter(u -> !Objects.equals(u.getId(), selfId)).ifPresent(u -> {
            throw new BadRequestException("Another account already uses this email");
        });
        target.setFullName(require(src.getFullName(), "Full name"));
        target.setEmail(email);
        target.setPhone(phone);
        target.setJobTitle(trimToNull(src.getJobTitle()));
        target.setDepartment(trimToNull(src.getDepartment()));
    }

    /** Only an admin may create, promote to, demote from or remove the ADMIN role. */
    private void checkMayGrant(Role role) {
        if (role != null && DataSeeder.ADMIN.equals(role.getRoleName()) && !currentIsAdmin()) {
            throw new BadRequestException("Only an admin can manage admin accounts");
        }
    }

    private static String currentEmail() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        return auth == null ? "" : auth.getName();
    }

    private static boolean currentIsAdmin() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        return auth != null && auth.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_" + DataSeeder.ADMIN));
    }

    Role resolveRole(Role ref) {
        if (ref != null && ref.getRoleName() != null && !ref.getRoleName().isBlank()) {
            return roleRepository.findByRoleName(ref.getRoleName().trim().toUpperCase())
                    .orElseThrow(() -> new BadRequestException("Unknown role " + ref.getRoleName()));
        }
        if (ref != null && ref.getId() != null) {
            return roleRepository.findById(ref.getId())
                    .orElseThrow(() -> new BadRequestException("Unknown role"));
        }
        return roleRepository.findByRoleName(DataSeeder.SALES_REP)
                .orElseThrow(() -> new IllegalStateException("Roles are not set up"));
    }
}
