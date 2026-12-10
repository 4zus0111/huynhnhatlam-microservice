package com.azus.contract_service.entity;

import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name = "rental_contracts")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class RentalContract {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false)
    private Long roomId;
    @Column(nullable = false)
    private Long tenantId;
    @Column(nullable = false)
    private LocalDate startDate;
    private LocalDate endDate;
    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal monthlyRent;
    @Column(precision = 12, scale = 2)
    private BigDecimal deposit;
    @Column(nullable = false)
    private String status;
}
