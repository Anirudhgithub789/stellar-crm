package com.stellarcrm.backend.service;

import com.stellarcrm.backend.dto.LoginRequest;
import com.stellarcrm.backend.dto.LoginResponse;
import com.stellarcrm.backend.entity.User;
import com.stellarcrm.backend.dto.LoginRequest;
import com.stellarcrm.backend.dto.LoginResponse;



import java.util.List;
import java.util.Optional;

public interface UserService {

    User registerUser(User user);

    List<User> getAllUsers();

    Optional<User> getUserById(Long id);
    User updateUser(Long id, User user);
    LoginResponse loginUser(LoginRequest request);

    Optional<User> getUserByEmail(String email);

    void deleteUser(Long id);
}