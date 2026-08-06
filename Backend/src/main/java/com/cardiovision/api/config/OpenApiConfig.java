package com.cardiovision.api.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.info.License;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI cardiovisionOpenAPI() {
        return new OpenAPI()
                .info(new Info()
                        .title("CardioVision Analytics API")
                        .description("Enterprise Cardiac Risk Prediction Platform - REST API Documentation")
                        .version("1.0.0")
                        .contact(new Contact()
                                .name("CardioVision Analytics Team")
                                .email("support@cardiovision.ai")
                                .url("https://cardiovision.ai"))
                        .license(new License()
                                .name("MIT License")
                                .url("https://opensource.org/licenses/MIT")));
    }
}
