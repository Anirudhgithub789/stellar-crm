package com.stellarcrm.backend.service;

import com.stellarcrm.backend.entity.Meeting;

import java.util.List;

public interface MeetingService {

    Meeting addMeeting(Meeting meeting);

    List<Meeting> getAllMeetings();

    Meeting getMeetingById(Long id);

    Meeting updateMeeting(Long id, Meeting meeting);

    void deleteMeeting(Long id);
}
