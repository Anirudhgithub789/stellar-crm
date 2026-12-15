package com.stellarcrm.backend.dto;

public class DashboardResponse {

    private long totalCustomers;
    private long totalLeads;
    private long totalDeals;
    private long totalTasks;
    private long totalMeetings;
    private double totalRevenue;

    public DashboardResponse() {
    }

    public long getTotalCustomers() {
        return totalCustomers;
    }

    public void setTotalCustomers(long totalCustomers) {
        this.totalCustomers = totalCustomers;
    }

    public long getTotalLeads() {
        return totalLeads;
    }

    public void setTotalLeads(long totalLeads) {
        this.totalLeads = totalLeads;
    }

    public long getTotalDeals() {
        return totalDeals;
    }

    public void setTotalDeals(long totalDeals) {
        this.totalDeals = totalDeals;
    }

    public long getTotalTasks() {
        return totalTasks;
    }

    public void setTotalTasks(long totalTasks) {
        this.totalTasks = totalTasks;
    }

    public long getTotalMeetings() {
        return totalMeetings;
    }

    public void setTotalMeetings(long totalMeetings) {
        this.totalMeetings = totalMeetings;
    }

    public double getTotalRevenue() {
        return totalRevenue;
    }

    public void setTotalRevenue(double totalRevenue) {
        this.totalRevenue = totalRevenue;
    }
}