package com.hospital.config;

import io.swagger.v3.oas.models.*;
import io.swagger.v3.oas.models.info.*;
import io.swagger.v3.oas.models.security.*;
import org.springframework.context.annotation.*;

@Configuration
public class SwaggerConfig {

    @Bean
    public OpenAPI openAPI() {
        return new OpenAPI()
            .info(new Info()
                .title("Hospital Management System API")
                .description("""
                    REST API for managing patients, doctors, and appointments.

                    **Authentication:** Use `/api/v1/auth/login` to get a JWT token,
                    then click **Authorize** and enter `Bearer <token>`.

                    **Roles:**
                    - `ADMIN` — full access
                    - `DOCTOR` — view own schedule, complete appointments
                    - `RECEPTIONIST` — manage patients & book appointments
                    - `PATIENT` — view own records & appointments
                    """)
                .version("1.0.0")
                .contact(new Contact()
                    .name("Hospital Dev Team")
                    .email("dev@cityhospital.com")))
            .addSecurityItem(new SecurityRequirement().addList("bearerAuth"))
            .components(new Components()
                .addSecuritySchemes("bearerAuth", new SecurityScheme()
                    .name("bearerAuth")
                    .type(SecurityScheme.Type.HTTP)
                    .scheme("bearer")
                    .bearerFormat("JWT")
                    .description("Enter your JWT token")));
    }
}
