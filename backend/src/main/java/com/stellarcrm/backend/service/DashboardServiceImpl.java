package com.stellarcrm.backend.service;

import com.stellarcrm.backend.dto.DashboardResponse;
import com.stellarcrm.backend.dto.DashboardResponse.MonthPoint;
import com.stellarcrm.backend.dto.DashboardResponse.NameValue;
import com.stellarcrm.backend.entity.Deal;
import com.stellarcrm.backend.entity.Lead;
import com.stellarcrm.backend.entity.Meeting;
import com.stellarcrm.backend.entity.Task;
import com.stellarcrm.backend.repository.*;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.Month;
import java.time.format.TextStyle;
import java.util.*;

@Service
public class DashboardServiceImpl implements DashboardService {

    private static final List<String> FUNNEL = List.of("New", "Contacted", "Qualified", "Proposal Sent", "Won");

    private final CustomerRepository customerRepository;
    private final LeadRepository leadRepository;
    private final DealRepository dealRepository;
    private final TaskRepository taskRepository;
    private final MeetingRepository meetingRepository;

    public DashboardServiceImpl(CustomerRepository customerRepository, LeadRepository leadRepository,
                                DealRepository dealRepository, TaskRepository taskRepository,
                                MeetingRepository meetingRepository) {
        this.customerRepository = customerRepository;
        this.leadRepository = leadRepository;
        this.dealRepository = dealRepository;
        this.taskRepository = taskRepository;
        this.meetingRepository = meetingRepository;
    }

    /** Compares status words regardless of case, spaces or underscores ("Proposal Sent" = "PROPOSAL_SENT"). */
    static String key(String s) {
        return s == null ? "" : s.replaceAll("[\\s_-]", "").toLowerCase(Locale.ROOT);
    }

    @Override
    public DashboardResponse getDashboardData() {
        List<Deal> deals = dealRepository.findAll();
        List<Lead> leads = leadRepository.findAll();
        List<Task> tasks = taskRepository.findAll();
        List<Meeting> meetings = meetingRepository.findAll();

        List<Deal> won = deals.stream().filter(d -> key(d.getStage()).equals("won")).toList();
        long lost = deals.stream().filter(d -> key(d.getStage()).equals("lost")).count();
        List<Deal> open = deals.stream()
                .filter(d -> !key(d.getStage()).equals("won") && !key(d.getStage()).equals("lost")).toList();

        BigDecimal revenue = sum(won);
        BigDecimal pipeline = sum(open);

        long openTasks = tasks.stream().filter(t -> !key(t.getStatus()).equals("completed")).count();
        LocalDateTime now = LocalDateTime.now();
        long upcoming = meetings.stream()
                .filter(m -> m.getMeetingDateTime() != null
                        && !m.getMeetingDateTime().isBefore(now)
                        && m.getMeetingDateTime().isBefore(now.plusDays(7))
                        && !key(m.getStatus()).equals("cancelled"))
                .count();

        int year = LocalDate.now().getYear();
        List<MonthPoint> monthly = new ArrayList<>();
        for (Month month : Month.values()) {
            List<Deal> inMonth = won.stream()
                    .filter(d -> d.getExpectedClosingDate() != null
                            && d.getExpectedClosingDate().getYear() == year
                            && d.getExpectedClosingDate().getMonth() == month)
                    .toList();
            monthly.add(new MonthPoint(month.getDisplayName(TextStyle.SHORT, Locale.ENGLISH), inMonth.size(), sum(inMonth)));
        }

        Map<String, Long> sources = new LinkedHashMap<>();
        for (Lead lead : leads) {
            String source = lead.getSource() == null || lead.getSource().isBlank() ? "Other" : lead.getSource().trim();
            sources.merge(source, 1L, Long::sum);
        }
        List<NameValue> leadSources = sources.entrySet().stream()
                .map(e -> new NameValue(e.getKey(), e.getValue())).toList();

        List<NameValue> funnel = FUNNEL.stream()
                .map(stage -> new NameValue(stage, leads.stream().filter(l -> key(l.getStatus()).equals(key(stage))).count()))
                .toList();

        return new DashboardResponse(
                customerRepository.count(), leads.size(), deals.size(), tasks.size(), meetings.size(),
                revenue, won.size(), lost, open.size(), pipeline, openTasks, upcoming,
                monthly, leadSources, funnel);
    }

    private static BigDecimal sum(List<Deal> deals) {
        return deals.stream()
                .map(d -> d.getAmount() == null ? BigDecimal.ZERO : d.getAmount())
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }
}
