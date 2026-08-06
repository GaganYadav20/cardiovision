package com.cardiovision.api.dto;
public class PredictionRequest {
    private Long ocrDataId;

    public PredictionRequest() {}

    public PredictionRequest(Long ocrDataId) {
        this.ocrDataId = ocrDataId;
    }

    public Long getOcrDataId() {
        return this.ocrDataId;
    }

    public void setOcrDataId(Long ocrDataId) {
        this.ocrDataId = ocrDataId;
    }

}
