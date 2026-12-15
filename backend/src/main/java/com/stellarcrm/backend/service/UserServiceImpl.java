package com.stellarcrm.backend.service;

import com.stellarcrm.backend.entity.User;
import com.stellarcrm.backend.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.security.crypto.password.PasswordEncoder;
import com.stellarcrm.backend.dto.LoginRequest;
import com.stellarcrm.backend.dto.LoginResponse;
import com.stellarcrm.backend.util.JwtService;

import java.util.List;
import java.util.Optional;

@Service
public class UserServiceImpl implements UserService {

    @Autowired
    private UserRepository userRepository;

    @Autowired
private PasswordEncoder passwordEncoder;

    @Autowired
private JwtService jwtService;

    @Override
    public User registerUser(User user) {
    user.setPassword(passwordEncoder.encode(user.getPassword()));
    return userRepository.save(user);
}
    @Override
public LoginResponse loginUser(LoginRequest request) {

    User user = userRepository.findByEmail(request.getEmail()).orElse(null);

    if (user == null) {
        return new LoginResponse("User not found", false, null);
    }

    if (!passwordEncoder.matches(request.getPassword(), user.getPassword())) {
        return new LoginResponse("Invalid password", false,null);
    }

    String token = jwtService.generateToken(user.getEmail());

    return new LoginResponse("Login Successful", true, token);
}

    @Override
    public List<User> getAllUsers() {
        return userRepository.findAll();
    }

    @Override
    public Optional<User> getUserById(Long id) {
        return userRepository.findById(id);
    }

    @Override
    public Optional<User> getUserByEmail(String email) {
        return userRepository.findByEmail(email);
    }
    @Override
public User updateUser(Long id, User user) {

    User existingUser = userRepository.findById(id)
            .orElseThrow(() -> new RuntimeException("User not found"));

    existingUser.setFullName(user.getFullName());
    existingUser.setEmail(user.getEmail());
    existingUser.setPhone(user.getPhone());

    return userRepository.save(existingUser);
}

    @Override
    public void deleteUser(Long id) {
        userRepository.deleteById(id);
    }
}