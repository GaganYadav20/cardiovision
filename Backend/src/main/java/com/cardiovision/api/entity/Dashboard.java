package com.cardiovision.api.entity;

import jakarta.persistence.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.math.BigDecimal;
import java.time.ZonedDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@Entity
@Table(name = "dashboard")
public class Dashboard {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "report_count")
    private Integer reportCount = 0;

    @Column(name = "prediction_count")
    private Integer predictionCount = 0;

    @JdbcTypeCode(SqlTypes.ARRAY)
    @Column(name = "heart_age", columnDefinition = "numeric[]")
    private List<BigDecimal> heartAge = new ArrayList<>();

    @JdbcTypeCode(SqlTypes.ARRAY)
    @Column(name = "severity", columnDefinition = "varchar[]")
    private List<String> severity = new ArrayList<>();

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "time_series", columnDefinition = "jsonb")
    private List<Map<String, Object>> timeSeries = new ArrayList<>();

    @Column(name = "plan")
    private String plan = "FREE";

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private ZonedDateTime createdAt;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    public Dashboard() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Integer getReportCount() { return reportCount; }
    public void setReportCount(Integer reportCount) { this.reportCount = reportCount; }

    public Integer getPredictionCount() { return predictionCount; }
    public void setPredictionCount(Integer predictionCount) { this.predictionCount = predictionCount; }

    public List<BigDecimal> getHeartAge() { return heartAge; }
    public void setHeartAge(List<BigDecimal> heartAge) { this.heartAge = heartAge; }

    public List<String> getSeverity() { return severity; }
    public void setSeverity(List<String> severity) { this.severity = severity; }

    public List<Map<String, Object>> getTimeSeries() { return timeSeries; }
    public void setTimeSeries(List<Map<String, Object>> timeSeries) { this.timeSeries = timeSeries; }

    public String getPlan() { return plan; }
    public void setPlan(String plan) { this.plan = plan; }

    public ZonedDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(ZonedDateTime createdAt) { this.createdAt = createdAt; }

    public User getUser() { return user; }
    public void setUser(User user) { this.user = user; }
}
