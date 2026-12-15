package com.stellarcrm.backend.dto;

import java.math.BigDecimal;
import java.util.List;

public record DashboardResponse(
        long totalCustomers,
        long totalLeads,
        long totalDeals,
        long totalTasks,
        long totalMeetings,
        BigDecimal totalRevenue,
        long dealsWon,
        long dealsLost,
        long openDeals,
        BigDecimal pipelineValue,
        long openTasks,
        long upcomingMeetings,
        List<MonthPoint> monthlySales,
        List<NameValue> leadSources,
        List<NameValue> leadFunnel) {

    /** Won deals closed in one month of the current year. */
    public record MonthPoint(String m, long sales, BigDecimal revenue) {}

    public record NameValue(String name, long value) {}
}
