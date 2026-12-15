package com.stellarcrm.backend.service;

import com.stellarcrm.backend.entity.User;

import java.util.List;

public interface UserService {

    User createUser(User user);

    List<User> getAllUsers();

    User getUserById(Long id);

    User updateUser(Long id, User user);

    void deleteUser(Long id, String currentUserEmail);
}
