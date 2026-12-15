package com.stellarcrm.backend.service;

import com.stellarcrm.backend.entity.Task;

import java.util.List;

public interface TaskService {

    Task addTask(Task task);

    List<Task> getAllTasks();

    Task getTaskById(Long id);

    Task updateTask(Long id, Task task);

    void deleteTask(Long id);
}
