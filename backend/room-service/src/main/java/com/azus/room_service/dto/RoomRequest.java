package com.azus.room_service.dto;

import lombok.*;

import java.math.BigDecimal;
import jakarta.validation.constraints.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class RoomRequest {

    @NotBlank @Size(max = 20) private String roomNumber;
    @NotBlank @Size(max = 60) private String roomType;
    @NotNull @Min(1) private Integer capacity;
    @NotNull @DecimalMin("0.0") private BigDecimal price;
    @Pattern(regexp = "AVAILABLE|OCCUPIED|MAINTENANCE") private String status;
}
