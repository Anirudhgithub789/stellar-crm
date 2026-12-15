package com.stellarcrm.backend.service;

import com.stellarcrm.backend.entity.Task;
import com.stellarcrm.backend.exception.ResourceNotFoundException;
import com.stellarcrm.backend.repository.TaskRepository;
import org.springframework.stereotype.Service;

import java.util.List;

import static com.stellarcrm.backend.service.References.require;
import static com.stellarcrm.backend.service.References.trimToNull;

@Service
public class TaskServiceImpl implements TaskService {

    private final TaskRepository taskRepository;
    private final References references;

    public TaskServiceImpl(TaskRepository taskRepository, References references) {
        this.taskRepository = taskRepository;
        this.references = references;
    }

    @Override
    public Task addTask(Task task) {
        Task entity = new Task();
        apply(entity, task);
        return taskRepository.save(entity);
    }

    @Override
    public List<Task> getAllTasks() {
        return taskRepository.findAll();
    }

    @Override
    public Task getTaskById(Long id) {
        return taskRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Task " + id + " was not found"));
    }

    @Override
    public Task updateTask(Long id, Task task) {
        Task entity = getTaskById(id);
        apply(entity, task);
        return taskRepository.save(entity);
    }

    @Override
    public void deleteTask(Long id) {
        taskRepository.delete(getTaskById(id));
        taskRepository.flush();
    }

    private void apply(Task target, Task src) {
        target.setTitle(require(src.getTitle(), "Title"));
        target.setDescription(trimToNull(src.getDescription()));
        target.setDueDate(require(src.getDueDate(), "Due date"));
        target.setPriority(require(src.getPriority(), "Priority"));
        target.setStatus(require(src.getStatus(), "Status"));
        target.setRelatedTo(trimToNull(src.getRelatedTo()));
        target.setAssignedEmployee(references.employee(src.getAssignedEmployee(), true));
    }
}
