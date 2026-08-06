package com.cardiovision.api.controller;

import com.cardiovision.api.entity.Dashboard;
import com.cardiovision.api.repository.DashboardRepository;
import com.cardiovision.api.repository.PredictionRepository;
import com.cardiovision.api.repository.OcrDataRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/dashboard")
public class DashboardController {

    private final DashboardRepository dashboardRepository;
    private final PredictionRepository predictionRepository;
    private final OcrDataRepository ocrDataRepository;

    public DashboardController(DashboardRepository dashboardRepository, PredictionRepository predictionRepository, OcrDataRepository ocrDataRepository) {
        this.dashboardRepository = dashboardRepository;
        this.predictionRepository = predictionRepository;
        this.ocrDataRepository = ocrDataRepository;
    }

    @GetMapping("/global-summary")
    public ResponseEntity<?> getGlobalSummary() {
        long totalReports = ocrDataRepository.count();
        long totalPredictions = predictionRepository.count();
        Long highRiskPatients = predictionRepository.countHighRiskPatients();
        Double avgHeartAge = predictionRepository.getAverageHeartAge();

        return ResponseEntity.ok(Map.of(
            "total_reports", totalReports,
            "total_predictions", totalPredictions,
            "high_risk_patients", highRiskPatients != null ? highRiskPatients : 0,
            "avg_heart_age", avgHeartAge != null ? Math.round(avgHeartAge) : 0
        ));
    }

    @GetMapping("/summary")
    public ResponseEntity<?> getSummary() {
        Dashboard dashboard = dashboardRepository.findFirstByOrderByIdAsc()
                .orElse(new Dashboard());

        String latestSeverity = "N/A";
        if (dashboard.getSeverity() != null && !dashboard.getSeverity().isEmpty()) {
            latestSeverity = dashboard.getSeverity().get(dashboard.getSeverity().size() - 1);
        }

        String latestHeartAge = "N/A";
        if (dashboard.getHeartAge() != null && !dashboard.getHeartAge().isEmpty()) {
            latestHeartAge = String.valueOf(dashboard.getHeartAge().get(dashboard.getHeartAge().size() - 1));
        }

        return ResponseEntity.ok(Map.of(
            "report_count", dashboard.getReportCount() != null ? dashboard.getReportCount() : 0,
            "prediction_count", dashboard.getPredictionCount() != null ? dashboard.getPredictionCount() : 0,
            "severity", latestSeverity,
            "heart_age", latestHeartAge,
            "plan", dashboard.getPlan() != null ? dashboard.getPlan() : "FREE"
        ));
    }

    @GetMapping("/heart-age-history")
    public ResponseEntity<?> getHeartAgeHistory() {
        Dashboard dashboard = dashboardRepository.findFirstByOrderByIdAsc()
                .orElse(new Dashboard());

        List<Map<String, Object>> chartData = new ArrayList<>();
        if (dashboard.getTimeSeries() != null && !dashboard.getTimeSeries().isEmpty()) {
            for (Map<String, Object> entry : dashboard.getTimeSeries()) {
                Map<String, Object> map = new HashMap<>();
                map.put("created_at", entry.get("date"));
                map.put("heart_age", entry.get("heart_age"));
                chartData.add(map);
            }
        }
        return ResponseEntity.ok(chartData);
    }

    @GetMapping("/charts")
    public ResponseEntity<?> getDashboardCharts() {
        return ResponseEntity.ok(Map.of("data", Map.of(
            "riskDistribution", Map.of(
                "Low Risk", 65,
                "Moderate Risk", 25,
                "High Risk", 10
            ),
            "topRiskFactors", List.of(
                Map.of("feature", "Age", "importance", 0.18),
                Map.of("feature", "Cholesterol", "importance", 0.15),
                Map.of("feature", "Max HR", "importance", 0.14),
                Map.of("feature", "Chest Pain", "importance", 0.12),
                Map.of("feature", "Oldpeak", "importance", 0.10)
            )
        )));
    }
}
