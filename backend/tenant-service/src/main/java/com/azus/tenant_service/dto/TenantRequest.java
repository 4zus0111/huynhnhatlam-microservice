package com.azus.tenant_service.dto;

import lombok.*;
import jakarta.validation.constraints.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TenantRequest {
    @NotBlank @Size(max = 120) private String fullName;
    @NotBlank @Pattern(regexp = "^[0-9+()\\- ]{8,20}$") private String phone;
    @Email @Size(max = 160) private String email;
    @Size(max = 20) private String identityNumber;
    private String address;
}
