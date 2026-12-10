package com.azus.tenant_service.dto;

import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TenantResponse {
    private Long id;
    private String fullName;
    private String phone;
    private String email;
    private String identityNumber;
    private String address;
    private Integer activeContractCount;
}
