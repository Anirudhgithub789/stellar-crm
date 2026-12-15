package com.stellarcrm.backend.service;

import com.stellarcrm.backend.config.DataSeeder;
import com.stellarcrm.backend.dto.*;
import com.stellarcrm.backend.entity.Role;
import com.stellarcrm.backend.entity.User;
import com.stellarcrm.backend.exception.BadRequestException;
import com.stellarcrm.backend.exception.UnauthorizedException;
import com.stellarcrm.backend.repository.UserRepository;
import com.stellarcrm.backend.util.JwtService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.security.SecureRandom;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class AuthService {

    private static final Logger log = LoggerFactory.getLogger(AuthService.class);
    private static final long OTP_TTL_SECONDS = 600;
    private static final int OTP_MAX_ATTEMPTS = 5;

    private final UserRepository userRepository;
    private final UserServiceImpl userService;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final SecureRandom random = new SecureRandom();
    private final Map<String, Otp> otps = new ConcurrentHashMap<>();

    private static final class Otp {
        final String code;
        final Instant expiresAt;
        int attempts;

        Otp(String code, Instant expiresAt) {
            this.code = code;
            this.expiresAt = expiresAt;
        }
    }

    public AuthService(UserRepository userRepository, UserServiceImpl userService,
                       PasswordEncoder passwordEncoder, JwtService jwtService) {
        this.userRepository = userRepository;
        this.userService = userService;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    public AuthResponse register(RegisterRequest request) {
        User profile = new User();
        profile.setFullName(request.getName());
        profile.setEmail(request.getEmail());
        profile.setPhone(request.getPhone());
        profile.setPassword(request.getPassword());
        // The very first account becomes the administrator; everyone after is a sales rep.
        Role role = userService.resolveRole(
                new Role(null, userRepository.count() == 0 ? DataSeeder.ADMIN : DataSeeder.SALES_REP));
        profile.setActive(true);
        User saved = userService.insert(profile, role);
        return new AuthResponse(jwtService.generateToken(saved.getEmail()), saved);
    }

    public AuthResponse login(LoginRequest request) {
        String email = normalize(request.getEmail());
        User user = userRepository.findByEmail(email).orElse(null);
        if (user == null || request.getPassword() == null
                || !passwordEncoder.matches(request.getPassword(), user.getPassword())) {
            throw new UnauthorizedException("Incorrect email or password");
        }
        if (!Boolean.TRUE.equals(user.getActive())) {
            throw new UnauthorizedException("This account has been deactivated");
        }
        return new AuthResponse(jwtService.generateToken(user.getEmail()), user);
    }

    public User me(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new UnauthorizedException("Your session is no longer valid"));
    }

    /** Updates the signed-in user's own profile and returns a fresh token (the email may have changed). */
    public AuthResponse updateMe(String email, User changes) {
        User user = me(email);
        userService.applyProfile(user, changes, user.getId());
        User saved = userRepository.save(user);
        return new AuthResponse(jwtService.generateToken(saved.getEmail()), saved);
    }

    public void changePassword(String email, ChangePasswordRequest request) {
        User user = me(email);
        if (request.getCurrentPassword() == null
                || !passwordEncoder.matches(request.getCurrentPassword(), user.getPassword())) {
            throw new BadRequestException("Your current password is incorrect");
        }
        user.setPassword(passwordEncoder.encode(validPassword(request.getNewPassword())));
        userRepository.save(user);
    }

    public void forgotPassword(PasswordResetRequest request) {
        String email = normalize(request.getEmail());
        if (userRepository.findByEmail(email).isEmpty()) {
            return; // Same answer whether or not the account exists.
        }
        String code = String.format("%06d", random.nextInt(1_000_000));
        otps.put(email, new Otp(code, Instant.now().plusSeconds(OTP_TTL_SECONDS)));
        // No email server is configured, so the code is written to the backend console.
        log.warn("Password reset code for {}: {} (valid for 10 minutes)", email, code);
    }

    public void verifyOtp(PasswordResetRequest request) {
        checkOtp(normalize(request.getEmail()), request.getOtp(), false);
    }

    public void resetPassword(PasswordResetRequest request) {
        String email = normalize(request.getEmail());
        String password = validPassword(request.getPassword());
        checkOtp(email, request.getOtp(), true);
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new BadRequestException("The reset code is invalid or has expired"));
        user.setPassword(passwordEncoder.encode(password));
        userRepository.save(user);
    }

    private void checkOtp(String email, String code, boolean consume) {
        Otp otp = otps.get(email);
        if (otp == null || Instant.now().isAfter(otp.expiresAt) || otp.attempts >= OTP_MAX_ATTEMPTS) {
            otps.remove(email);
            throw new BadRequestException("The reset code is invalid or has expired. Request a new one.");
        }
        if (code == null || !otp.code.equals(code.trim())) {
            otp.attempts++;
            throw new BadRequestException("The reset code is incorrect");
        }
        if (consume) otps.remove(email);
    }

    private static String validPassword(String password) {
        if (password == null || password.length() < 8) {
            throw new BadRequestException("Password must be at least 8 characters");
        }
        return password;
    }

    private static String normalize(String email) {
        if (email == null || email.isBlank()) throw new BadRequestException("Email is required");
        return email.trim().toLowerCase();
    }
}
