package com.azus.contract_service.dto;

import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import jakarta.validation.constraints.*;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class ContractRequest {
    @NotNull @Positive private Long roomId;
    @NotNull @Positive private Long tenantId;
    @NotNull private LocalDate startDate;
    private LocalDate endDate;
    @NotNull @DecimalMin("0.0") private BigDecimal monthlyRent;
    @DecimalMin("0.0") private BigDecimal deposit;
    private String status;

    @AssertTrue(message = "End date must not be before start date")
    public boolean isDateRangeValid() {
        return endDate == null || startDate == null || !endDate.isBefore(startDate);
    }
}
