package com.stellarcrm.backend.service;

import com.stellarcrm.backend.entity.Task;

import java.util.List;
import java.util.Optional;

public interface TaskService {

    Task addTask(Task task);

    List<Task> getAllTasks();

    Optional<Task> getTaskById(Long id);

    Task updateTask(Long id, Task task);

    void deleteTask(Long id);
}