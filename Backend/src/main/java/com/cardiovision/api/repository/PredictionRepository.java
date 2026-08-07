package com.cardiovision.api.repository;

import com.cardiovision.api.entity.Prediction;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface PredictionRepository extends JpaRepository<Prediction, Long> {
    
    @Query("SELECT COUNT(p.id) FROM Prediction p WHERE p.riskCategory IN ('HIGH', 'CRITICAL')")
    Long countHighRiskPatients();
    
    @Query("SELECT p.heartAge FROM Prediction p")
    List<java.math.BigDecimal> getAllHeartAges();
    
    @Query("SELECT AVG(p.heartAge) FROM Prediction p")
    Double getAverageHeartAge();
    
    @Query("SELECT p.riskCategory, COUNT(p.id) FROM Prediction p GROUP BY p.riskCategory")
    List<Object[]> getRiskDistribution();
}
