package com.cardiovision.api.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.web.client.RestTemplate;
import org.springframework.http.ResponseEntity;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import com.cardiovision.api.repository.PredictionRepository;
import com.cardiovision.api.entity.Prediction;
import java.util.Map;
import java.util.HashMap;
import java.util.List;
import java.util.ArrayList;
import java.math.BigDecimal;
import java.time.Duration;
import java.time.format.DateTimeFormatter;

import com.cardiovision.api.repository.DashboardRepository;
import com.cardiovision.api.entity.Dashboard;

/**
 * Service class responsible for managing cardiovascular risk predictions.
 * Communicates with the internal FastAPI prediction engine and updates the dashboard statistics.
 */
@Service
public class PredictionService {
    private static final Logger log = LoggerFactory.getLogger(PredictionService.class);
    private final PredictionRepository predictionRepository;
    private final DashboardRepository dashboardRepository;

    @Value("${ai.service.url}")
    private String aiServiceUrl;

    private final RestTemplate restTemplate;
    
    public PredictionService(PredictionRepository predictionRepository, DashboardRepository dashboardRepository) {
        this.predictionRepository = predictionRepository;
        this.dashboardRepository = dashboardRepository;

        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout((int) Duration.ofSeconds(5).toMillis());
        factory.setReadTimeout((int) Duration.ofSeconds(30).toMillis());
        this.restTemplate = new RestTemplate(factory);
    }

    public Prediction runAndSavePrediction(Map<String, Object> payload, com.cardiovision.api.entity.User user) {
        try {
            String aiUrl = aiServiceUrl + "/ai/predict";
            
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            
            HttpEntity<Map<String, Object>> request = new HttpEntity<>(payload, headers);
            ResponseEntity<Map> response = restTemplate.postForEntity(aiUrl, request, Map.class);
            
            if (response.getStatusCode().is2xxSuccessful() && response.getBody() != null) {
                Map<String, Object> resBody = response.getBody();
                
                Prediction prediction = new Prediction();
                
                if (resBody.containsKey("models_used")) {
                    List<String> models = (List<String>) resBody.get("models_used");
                    prediction.setModelUsed(String.join(", ", models));
                } else {
                    prediction.setModelUsed("Fused Predictor");
                }
                
                Object riskScoreObj = resBody.get("fused_risk_score");
                if (riskScoreObj instanceof Number) {
                    prediction.setRiskScore(new BigDecimal(riskScoreObj.toString()));
                }
                
                if (resBody.containsKey("fused_risk_category")) {
                    prediction.setRiskCategory(resBody.get("fused_risk_category").toString());
                }
                
                if (resBody.containsKey("chronological_age") && resBody.get("chronological_age") != null) {
                    Object ageObj = resBody.get("chronological_age");
                    if (ageObj instanceof Number) {
                        prediction.setHeartAge(new BigDecimal(ageObj.toString()));
                    } else {
                        prediction.setHeartAge(new BigDecimal(ageObj.toString()));
                    }
                }
                
                // The fused predictor does not return confidence/recommendations.
                prediction.setActions("[]");
                prediction.setUser(user);
                Prediction savedPrediction = predictionRepository.save(prediction);
                
                // Fetch the dashboard record, or create if not exists
                Dashboard dashboard = dashboardRepository.findByUser(user)
                        .orElseGet(() -> {
                            Dashboard d = new Dashboard();
                            d.setPlan("FREE");
                            d.setReportCount(0);
                            d.setPredictionCount(0);
                            d.setUser(user);
                            return dashboardRepository.save(d);
                        });
                
                // Update counts and arrays
                dashboard.setPredictionCount(dashboard.getPredictionCount() + 1);
                
                if (prediction.getRiskCategory() != null) {
                    if (dashboard.getSeverity() == null) {
                        dashboard.setSeverity(new ArrayList<>());
                    }
                    dashboard.getSeverity().add(prediction.getRiskCategory());
                }
                
                if (prediction.getHeartAge() != null) {
                    if (dashboard.getHeartAge() == null) {
                        dashboard.setHeartAge(new ArrayList<>());
                    }
                    dashboard.getHeartAge().add(prediction.getHeartAge());
                }
                
                DateTimeFormatter formatter = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");
                String currentDate = java.time.LocalDateTime.now().format(formatter);
                
                // Update time_series JSONB
                List<Map<String, Object>> seriesList = dashboard.getTimeSeries();
                if (seriesList == null) {
                    seriesList = new ArrayList<>();
                }
                
                Map<String, Object> newEntry = new HashMap<>();
                newEntry.put("date", currentDate);
                newEntry.put("risk", prediction.getRiskScore());
                newEntry.put("heart_age", prediction.getHeartAge());
                newEntry.put("severity", prediction.getRiskCategory());
                seriesList.add(newEntry);
                
                dashboard.setTimeSeries(seriesList);
                
                dashboardRepository.save(dashboard);
                
                return savedPrediction;
            } else {
                throw new RuntimeException("AI Service returned error: " + response.getStatusCode());
            }
        } catch (Exception e) {
            log.error("Failed to run ML prediction", e);
            throw new RuntimeException("Prediction failed", e);
        }
    }
}
