package com.stellarcrm.backend.service;

import com.stellarcrm.backend.entity.Meeting;
import com.stellarcrm.backend.exception.ResourceNotFoundException;
import com.stellarcrm.backend.repository.MeetingRepository;
import org.springframework.stereotype.Service;

import java.util.List;

import static com.stellarcrm.backend.service.References.require;
import static com.stellarcrm.backend.service.References.trimToNull;

@Service
public class MeetingServiceImpl implements MeetingService {

    private final MeetingRepository meetingRepository;
    private final References references;

    public MeetingServiceImpl(MeetingRepository meetingRepository, References references) {
        this.meetingRepository = meetingRepository;
        this.references = references;
    }

    @Override
    public Meeting addMeeting(Meeting meeting) {
        Meeting entity = new Meeting();
        apply(entity, meeting);
        return meetingRepository.save(entity);
    }

    @Override
    public List<Meeting> getAllMeetings() {
        return meetingRepository.findAll();
    }

    @Override
    public Meeting getMeetingById(Long id) {
        return meetingRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Meeting " + id + " was not found"));
    }

    @Override
    public Meeting updateMeeting(Long id, Meeting meeting) {
        Meeting entity = getMeetingById(id);
        apply(entity, meeting);
        return meetingRepository.save(entity);
    }

    @Override
    public void deleteMeeting(Long id) {
        meetingRepository.delete(getMeetingById(id));
        meetingRepository.flush();
    }

    private void apply(Meeting target, Meeting src) {
        target.setTitle(require(src.getTitle(), "Title"));
        target.setAgenda(trimToNull(src.getAgenda()));
        target.setMeetingDateTime(require(src.getMeetingDateTime(), "Date and time"));
        target.setLocation(trimToNull(src.getLocation()));
        target.setCustomer(references.customer(src.getCustomer()));
        target.setAssignedEmployee(references.employee(src.getAssignedEmployee(), true));
        target.setStatus(require(src.getStatus(), "Status"));
        target.setMeetingType(trimToNull(src.getMeetingType()));
        Integer d = src.getDurationMinutes();
        target.setDurationMinutes(d == null || d <= 0 ? 30 : d);
    }
}
