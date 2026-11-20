package com.azus.room_service.dto;

import lombok.*;

import java.math.BigDecimal;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class RoomResponse {

    private Long id;
    private String roomNumber;
    private String roomType;
    private Integer capacity;
    private BigDecimal price;
    private String status;
}