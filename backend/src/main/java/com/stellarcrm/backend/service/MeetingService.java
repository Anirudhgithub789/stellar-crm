package com.stellarcrm.backend.service;

import com.stellarcrm.backend.entity.Meeting;

import java.util.List;
import java.util.Optional;

public interface MeetingService {

    Meeting addMeeting(Meeting meeting);

    List<Meeting> getAllMeetings();

    Optional<Meeting> getMeetingById(Long id);

    Meeting updateMeeting(Long id, Meeting meeting);

    void deleteMeeting(Long id);
}