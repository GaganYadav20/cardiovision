package com.cardiovision.api.entity;

import jakarta.persistence.*;
import org.hibernate.annotations.CreationTimestamp;
import java.math.BigDecimal;
import java.time.ZonedDateTime;

@Entity
@Table(name = "predictions")
public class Prediction {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "model_used")
    private String modelUsed;

    @Column(name = "risk_score")
    private BigDecimal riskScore;
    
    @Column(name = "risk_category")
    private String riskCategory;
    
    @Column(name = "confidence_score")
    private BigDecimal confidenceScore;
    
    @Column(name = "heart_age")
    private BigDecimal heartAge;

    @Column(name = "actions", columnDefinition = "TEXT")
    private String actions;

    @CreationTimestamp
    @Column(updatable = false)
    private ZonedDateTime createdAt;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    public Prediction() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getModelUsed() { return modelUsed; }
    public void setModelUsed(String modelUsed) { this.modelUsed = modelUsed; }

    public BigDecimal getRiskScore() { return riskScore; }
    public void setRiskScore(BigDecimal riskScore) { this.riskScore = riskScore; }
    
    public String getRiskCategory() { return riskCategory; }
    public void setRiskCategory(String riskCategory) { this.riskCategory = riskCategory; }
    
    public BigDecimal getConfidenceScore() { return confidenceScore; }
    public void setConfidenceScore(BigDecimal confidenceScore) { this.confidenceScore = confidenceScore; }
    
    public BigDecimal getHeartAge() { return heartAge; }
    public void setHeartAge(BigDecimal heartAge) { this.heartAge = heartAge; }

    public String getActions() { return actions; }
    public void setActions(String actions) { this.actions = actions; }
    public ZonedDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(ZonedDateTime createdAt) { this.createdAt = createdAt; }

    public User getUser() { return user; }
    public void setUser(User user) { this.user = user; }
}
