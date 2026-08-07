package com.cardiovision.api.entity;

import jakarta.persistence.*;
import org.hibernate.annotations.CreationTimestamp;
import java.math.BigDecimal;
import java.time.ZonedDateTime;

@Entity
@Table(name = "ocr_data")
public class OcrData {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "age")
    private BigDecimal age;

    @Column(name = "sex", length = 10)
    private String sex;

    @Column(name = "chest_pain_type")
    private BigDecimal chestPainType;

    @Column(name = "resting_bp")
    private BigDecimal restingBp;

    @Column(name = "cholesterol")
    private BigDecimal cholesterol;

    @Column(name = "fasting_bs")
    private BigDecimal fastingBs;

    @Column(name = "resting_ecg")
    private BigDecimal restingEcg;

    @Column(name = "max_hr")
    private BigDecimal maxHr;

    @Column(name = "exercise_angina")
    private BigDecimal exerciseAngina;

    @Column(name = "oldpeak")
    private BigDecimal oldpeak;

    @Column(name = "st_slope")
    private BigDecimal stSlope;

    @Column(name = "num_major_vessels")
    private BigDecimal numMajorVessels;

    @Column(name = "thal")
    private BigDecimal thal;

    @Column(name = "bmi")
    private BigDecimal bmi;

    @Column(name = "height")
    private BigDecimal height;

    @Column(name = "weight")
    private BigDecimal weight;

    @Column(name = "systolic_bp")
    private BigDecimal systolicBp;

    @Column(name = "diastolic_bp")
    private BigDecimal diastolicBp;

    @Column(name = "glucose")
    private BigDecimal glucose;

    @Column(name = "physical_activity")
    private BigDecimal physicalActivity;

    @Column(name = "pulse_pressure")
    private BigDecimal pulsePressure;

    @Column(name = "map")
    private BigDecimal map;

    @Column(name = "risk_factor_count")
    private BigDecimal riskFactorCount;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private ZonedDateTime createdAt;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    public OcrData() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    
    public BigDecimal getAge() { return age; }
    public void setAge(BigDecimal age) { this.age = age; }

    public String getSex() { return sex; }
    public void setSex(String sex) { this.sex = sex; }

    public BigDecimal getChestPainType() { return chestPainType; }
    public void setChestPainType(BigDecimal chestPainType) { this.chestPainType = chestPainType; }

    public BigDecimal getRestingBp() { return restingBp; }
    public void setRestingBp(BigDecimal restingBp) { this.restingBp = restingBp; }

    public BigDecimal getCholesterol() { return cholesterol; }
    public void setCholesterol(BigDecimal cholesterol) { this.cholesterol = cholesterol; }

    public BigDecimal getFastingBs() { return fastingBs; }
    public void setFastingBs(BigDecimal fastingBs) { this.fastingBs = fastingBs; }

    public BigDecimal getRestingEcg() { return restingEcg; }
    public void setRestingEcg(BigDecimal restingEcg) { this.restingEcg = restingEcg; }

    public BigDecimal getMaxHr() { return maxHr; }
    public void setMaxHr(BigDecimal maxHr) { this.maxHr = maxHr; }

    public BigDecimal getExerciseAngina() { return exerciseAngina; }
    public void setExerciseAngina(BigDecimal exerciseAngina) { this.exerciseAngina = exerciseAngina; }

    public BigDecimal getOldpeak() { return oldpeak; }
    public void setOldpeak(BigDecimal oldpeak) { this.oldpeak = oldpeak; }

    public BigDecimal getStSlope() { return stSlope; }
    public void setStSlope(BigDecimal stSlope) { this.stSlope = stSlope; }

    public BigDecimal getNumMajorVessels() { return numMajorVessels; }
    public void setNumMajorVessels(BigDecimal numMajorVessels) { this.numMajorVessels = numMajorVessels; }

    public BigDecimal getThal() { return thal; }
    public void setThal(BigDecimal thal) { this.thal = thal; }

    public BigDecimal getBmi() { return bmi; }
    public void setBmi(BigDecimal bmi) { this.bmi = bmi; }

    public BigDecimal getPulsePressure() { return pulsePressure; }
    public void setPulsePressure(BigDecimal pulsePressure) { this.pulsePressure = pulsePressure; }

    public BigDecimal getMap() { return map; }
    public void setMap(BigDecimal map) { this.map = map; }

    public BigDecimal getRiskFactorCount() { return riskFactorCount; }
    public void setRiskFactorCount(BigDecimal riskFactorCount) { this.riskFactorCount = riskFactorCount; }

    public BigDecimal getHeight() { return height; }
    public void setHeight(BigDecimal height) { this.height = height; }

    public BigDecimal getWeight() { return weight; }
    public void setWeight(BigDecimal weight) { this.weight = weight; }

    public BigDecimal getSystolicBp() { return systolicBp; }
    public void setSystolicBp(BigDecimal systolicBp) { this.systolicBp = systolicBp; }

    public BigDecimal getDiastolicBp() { return diastolicBp; }
    public void setDiastolicBp(BigDecimal diastolicBp) { this.diastolicBp = diastolicBp; }

    public BigDecimal getGlucose() { return glucose; }
    public void setGlucose(BigDecimal glucose) { this.glucose = glucose; }

    public BigDecimal getPhysicalActivity() { return physicalActivity; }
    public void setPhysicalActivity(BigDecimal physicalActivity) { this.physicalActivity = physicalActivity; }

    public ZonedDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(ZonedDateTime createdAt) { this.createdAt = createdAt; }

    public User getUser() { return user; }
    public void setUser(User user) { this.user = user; }
}
