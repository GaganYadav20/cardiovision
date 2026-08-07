package com.cardiovision.api.controller;

import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.http.ResponseEntity;
import com.cardiovision.api.service.OcrService;
import com.cardiovision.api.entity.OcrData;
import java.util.Map;

/**
 * Controller for handling Optical Character Recognition (OCR) tasks.
 * Manages uploading medical reports and saving validated OCR data.
 */
@RestController
@RequestMapping("/api/ocr")
public class OcrController {

    private final OcrService ocrService;
    public OcrController(OcrService ocrService) {
        this.ocrService = ocrService;
    }


    /**
     * Extracts clinical features from an uploaded medical report image or PDF.
     * Forwards the file to the internal FastAPI service for processing.
     *
     * @param file The medical report file to process.
     * @return A map containing the extracted clinical data.
     */
    @PostMapping("/extract")
    public ResponseEntity<?> extract(
        @RequestParam("file") MultipartFile file
    ) {
        try {
            Map extractedData = ocrService.extractData(file);
            return ResponseEntity.ok(extractedData);
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(Map.of("error", e.getMessage()));
        }
    }
    
    /**
     * Saves the user-validated OCR data to the database.
     *
     * @param data The validated OCR data payload.
     * @return The saved OcrData entity.
     */
    @PostMapping("/save")
    public ResponseEntity<?> saveOcrData(
        @RequestBody Map<String, Object> data,
        @org.springframework.security.core.annotation.AuthenticationPrincipal com.cardiovision.api.entity.User user
    ) {
        try {
            OcrData saved = ocrService.saveOcrData(data, user);
            return ResponseEntity.ok(saved);
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(Map.of("error", e.getMessage()));
        }
    }
}
