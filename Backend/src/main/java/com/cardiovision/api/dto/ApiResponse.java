package com.cardiovision.api.dto;

public class ApiResponse<T> {
    private String status;
    private String message;
    private T data;
    private Error error;
    private PageMeta page;

    public ApiResponse() {}
    public ApiResponse(String status, String message, T data, Error error, PageMeta page) {
        this.status = status;
        this.message = message;
        this.data = data;
        this.error = error;
        this.page = page;
    }
    
    public String getStatus() { return status; }
    public String getMessage() { return message; }
    public T getData() { return data; }
    public Error getError() { return error; }
    public PageMeta getPage() { return page; }

    public static <T> ApiResponse<T> success(T data, String message) {
        return new ApiResponse<>("SUCCESS", message, data, null, null);
    }
    
    public static <T> ApiResponse<T> success(T data) {
        return success(data, "Operation successful");
    }

    public static <T> ApiResponse<T> error(String message, String code, String details) {
        return new ApiResponse<>("ERROR", message, null, new Error(code, details), null);
    }

    public static class Error {
        private String code;
        private String details;
        public Error() {}
        public Error(String code, String details) { this.code = code; this.details = details; }
        public String getCode() { return code; }
        public String getDetails() { return details; }
        
        public static Error builder() { return new Error(); }
        public Error code(String c) { this.code = c; return this; }
        public Error details(String d) { this.details = d; return this; }
        public Error build() { return this; }
    }

    public static class PageMeta {
        private int size;
        private long totalElements;
        private int totalPages;
        private int number;
        public PageMeta() {}
        public PageMeta(int size, long totalElements, int totalPages, int number) {
            this.size = size; this.totalElements = totalElements; this.totalPages = totalPages; this.number = number;
        }
        public int getSize() { return size; }
        public long getTotalElements() { return totalElements; }
        public int getTotalPages() { return totalPages; }
        public int getNumber() { return number; }
    }
}
