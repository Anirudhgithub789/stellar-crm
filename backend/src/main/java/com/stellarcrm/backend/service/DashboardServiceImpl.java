package com.stellarcrm.backend.service;

import com.stellarcrm.backend.dto.DashboardResponse;
import com.stellarcrm.backend.repository.CustomerRepository;
import com.stellarcrm.backend.repository.DealRepository;
import com.stellarcrm.backend.repository.LeadRepository;
import com.stellarcrm.backend.repository.MeetingRepository;
import com.stellarcrm.backend.repository.TaskRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

@Service
public class DashboardServiceImpl implements DashboardService {

    @Autowired
    private CustomerRepository customerRepository;

    @Autowired
    private LeadRepository leadRepository;

    @Autowired
    private DealRepository dealRepository;

    @Autowired
    private TaskRepository taskRepository;

    @Autowired
    private MeetingRepository meetingRepository;

    @Override
    public DashboardResponse getDashboardData() {

        DashboardResponse response = new DashboardResponse();

        response.setTotalCustomers(customerRepository.count());
        response.setTotalLeads(leadRepository.count());
        response.setTotalDeals(dealRepository.count());
        response.setTotalTasks(taskRepository.count());
        response.setTotalMeetings(meetingRepository.count());

        response.setTotalRevenue(0);

        return response;
    }
}