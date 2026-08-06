package com.cardiovision.api.dto;
public class PredictionResponse {
    private Long predictionId;
    private String riskScore;
    private String llmAnalysis;

    public PredictionResponse() {}

    public PredictionResponse(Long predictionId, String riskScore, String llmAnalysis) {
        this.predictionId = predictionId;
        this.riskScore = riskScore;
        this.llmAnalysis = llmAnalysis;
    }

    public Long getPredictionId() {
        return this.predictionId;
    }

    public void setPredictionId(Long predictionId) {
        this.predictionId = predictionId;
    }

    public String getRiskScore() {
        return this.riskScore;
    }

    public void setRiskScore(String riskScore) {
        this.riskScore = riskScore;
    }

    public String getLlmAnalysis() {
        return this.llmAnalysis;
    }

    public void setLlmAnalysis(String llmAnalysis) {
        this.llmAnalysis = llmAnalysis;
    }

}
