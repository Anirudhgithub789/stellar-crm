package com.stellarcrm.backend.repository;

import com.stellarcrm.backend.entity.Task;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TaskRepository extends JpaRepository<Task, Long> {
}