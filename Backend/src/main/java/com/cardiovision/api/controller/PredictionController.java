package com.cardiovision.api.controller;

import com.cardiovision.api.entity.Prediction;
import com.cardiovision.api.repository.PredictionRepository;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.PathVariable;
import com.cardiovision.api.service.PredictionService;

import java.util.List;
import java.util.Map;

/**
 * Controller for handling cardiovascular risk predictions.
 * Manages generating new predictions and fetching prediction history.
 */
@RestController
@RequestMapping("/api/predictions")
public class PredictionController {

    private final PredictionRepository predictionRepository;
    private final PredictionService predictionService;

    public PredictionController(PredictionRepository predictionRepository, PredictionService predictionService) {
        this.predictionRepository = predictionRepository;
        this.predictionService = predictionService;
    }

    /**
     * Retrieves the prediction history, ordered by creation date descending.
     *
     * @return A list of past predictions, ordered by creation date descending.
     */
    @GetMapping("/history")
    public ResponseEntity<?> getPredictionHistory() {
        List<Prediction> predictions = predictionRepository.findAll(
                Sort.by(Sort.Direction.DESC, "createdAt"));
        return ResponseEntity.ok(Map.of("data", predictions));
    }

    /**
     * Retrieves a specific prediction by its ID.
     *
     * @param id The ID of the prediction to retrieve.
     * @return The requested Prediction entity.
     */
    @GetMapping("/{id}")
    public ResponseEntity<?> getPrediction(@PathVariable Long id) {
        Prediction prediction = predictionRepository.findById(id)
            .orElseThrow(() -> new RuntimeException("Prediction not found"));

        return ResponseEntity.ok(Map.of("data", prediction));
    }

    /**
     * Generates a new cardiovascular risk prediction based on provided features.
     * Calls the internal FastAPI service to run XGBoost/Random Forest models.
     *
     * @param payload The clinical features and optional model name to use for prediction.
     * @return The newly generated Prediction entity.
     */
    @PostMapping("/predict")
    public ResponseEntity<?> predict(@RequestBody Map<String, Object> payload) {
        try {
            Map<String, Object> features = (Map<String, Object>) payload.get("features");
            String modelName = payload.getOrDefault("model_name", "random_forest").toString();

            Prediction prediction = predictionService.runAndSavePrediction(features, modelName);
            return ResponseEntity.ok(Map.of("data", prediction));
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(Map.of("error", e.getMessage()));
        }
    }
}
