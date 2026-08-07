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
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.core.io.ByteArrayResource;
import com.cardiovision.api.repository.OcrDataRepository;
import com.cardiovision.api.entity.OcrData;
import java.util.Map;
import java.math.BigDecimal;
import java.time.Duration;

import com.cardiovision.api.repository.DashboardRepository;
import com.cardiovision.api.entity.Dashboard;

/**
 * Service class responsible for handling OCR extraction and validation.
 * Acts as a bridge between the Spring Boot backend and the internal FastAPI OCR endpoints.
 */
@Service
public class OcrService {
    private static final Logger log = LoggerFactory.getLogger(OcrService.class);
    private final OcrDataRepository ocrDataRepository;
    private final DashboardRepository dashboardRepository;

    @Value("${ai.service.url}")
    private String aiServiceUrl;

    private final RestTemplate restTemplate;
    
    public OcrService(OcrDataRepository ocrDataRepository, DashboardRepository dashboardRepository) {
        this.ocrDataRepository = ocrDataRepository;
        this.dashboardRepository = dashboardRepository;

        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout((int) Duration.ofSeconds(10).toMillis());
        factory.setReadTimeout((int) Duration.ofSeconds(300).toMillis());
        this.restTemplate = new RestTemplate(factory);
    }

    public Map extractData(MultipartFile file) {
        try {
            String aiUrl = aiServiceUrl + "/ai/ocr/extract";
            
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.MULTIPART_FORM_DATA);
            
            MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();
            body.add("file", new ByteArrayResource(file.getBytes()) {
                @Override
                public String getFilename() {
                    return file.getOriginalFilename();
                }
            });
            
            HttpEntity<MultiValueMap<String, Object>> requestEntity = new HttpEntity<>(body, headers);
            ResponseEntity<Map> response = restTemplate.postForEntity(aiUrl, requestEntity, Map.class);
            
            if (response.getStatusCode().is2xxSuccessful() && response.getBody() != null) {
                return response.getBody(); // Returns the extracted fields for review
            } else {
                throw new RuntimeException("OCR extraction failed");
            }
        } catch (Exception e) {
            log.error("Failed to extract OCR data", e);
            throw new RuntimeException("OCR extraction failed", e);
        }
    }

    private BigDecimal parseBD(Map<String, Object> data, String key) {
        if (data.containsKey(key) && data.get(key) != null) {
            try {
                return new BigDecimal(data.get(key).toString());
            } catch(Exception e) {
                return null;
            }
        }
        return null;
    }

    public OcrData saveOcrData(Map<String, Object> data, com.cardiovision.api.entity.User user) {
        
        // Strict Backend Validation (sex removed from numeric validation if it's M/F now)
        validateRange(data, "age", 18.0, 120.0);
        validateRange(data, "chest_pain_type", 0.0, 3.0);
        validateRange(data, "resting_bp", 60.0, 250.0);
        validateRange(data, "cholesterol", 50.0, 600.0);
        validateRange(data, "fasting_bs", 0.0, 1.0);
        validateRange(data, "resting_ecg", 0.0, 2.0);
        validateRange(data, "max_hr", 40.0, 220.0);
        validateRange(data, "exercise_angina", 0.0, 1.0);
        validateRange(data, "oldpeak", -3.0, 7.0);
        validateRange(data, "st_slope", 0.0, 2.0);
        validateRange(data, "num_major_vessels", 0.0, 4.0);
        validateRange(data, "thal", 0.0, 3.0);
        validateRange(data, "bmi", 10.0, 60.0);
        validateRange(data, "height", 50.0, 250.0);
        validateRange(data, "weight", 20.0, 300.0);
        validateRange(data, "systolic_bp", 60.0, 250.0);
        validateRange(data, "diastolic_bp", 40.0, 150.0);
        validateRange(data, "glucose", 40.0, 500.0);
        validateRange(data, "physical_activity", 0.0, 1.0);
        validateRange(data, "pulse_pressure", 10.0, 150.0);
        validateRange(data, "map", 40.0, 200.0);
        validateRange(data, "risk_factor_count", 0.0, 15.0);

        OcrData ocrData = new OcrData();

        ocrData.setAge(parseBD(data, "age"));
        
        if (data.containsKey("sex") && data.get("sex") != null) {
            String s = data.get("sex").toString();
            if (s.equals("0") || s.equalsIgnoreCase("f") || s.equalsIgnoreCase("female")) {
                ocrData.setSex("F");
            } else if (s.equals("1") || s.equalsIgnoreCase("m") || s.equalsIgnoreCase("male")) {
                ocrData.setSex("M");
            } else {
                ocrData.setSex(s);
            }
        }

        ocrData.setChestPainType(parseBD(data, "chest_pain_type"));
        ocrData.setRestingBp(parseBD(data, "resting_bp"));
        ocrData.setCholesterol(parseBD(data, "cholesterol"));
        ocrData.setFastingBs(parseBD(data, "fasting_bs"));
        ocrData.setRestingEcg(parseBD(data, "resting_ecg"));
        ocrData.setMaxHr(parseBD(data, "max_hr"));
        ocrData.setExerciseAngina(parseBD(data, "exercise_angina"));
        ocrData.setOldpeak(parseBD(data, "oldpeak"));
        ocrData.setStSlope(parseBD(data, "st_slope"));
        ocrData.setNumMajorVessels(parseBD(data, "num_major_vessels"));
        ocrData.setThal(parseBD(data, "thal"));
        ocrData.setBmi(parseBD(data, "bmi"));
        
        // XGBoost New Fields
        ocrData.setHeight(parseBD(data, "height"));
        ocrData.setWeight(parseBD(data, "weight"));
        ocrData.setSystolicBp(parseBD(data, "systolic_bp"));
        ocrData.setDiastolicBp(parseBD(data, "diastolic_bp"));
        ocrData.setGlucose(parseBD(data, "glucose"));
        ocrData.setPhysicalActivity(parseBD(data, "physical_activity"));
        ocrData.setUser(user);
        ocrData.setPulsePressure(parseBD(data, "pulse_pressure"));
        ocrData.setMap(parseBD(data, "map"));
        ocrData.setRiskFactorCount(parseBD(data, "risk_factor_count"));
        
        OcrData savedData = ocrDataRepository.save(ocrData);
        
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
        
        // Update report count
        dashboard.setReportCount(dashboard.getReportCount() + 1);
        
        dashboardRepository.save(dashboard);
        
        return savedData;
    }
    
    private void validateRange(Map<String, Object> data, String key, double min, double max) {
        if (!data.containsKey(key) || data.get(key) == null || data.get(key).toString().isEmpty()) return;
        try {
            double value = Double.parseDouble(data.get(key).toString());
            if (value < min || value > max) {
                throw new RuntimeException("Enter values correctly in given ranges or allowed values. Field '" + key + "' is out of bounds [" + min + " - " + max + "].");
            }
        } catch (NumberFormatException e) {
            throw new RuntimeException("Enter values correctly in given ranges or allowed values. Field '" + key + "' must be a number.");
        }
    }
}
