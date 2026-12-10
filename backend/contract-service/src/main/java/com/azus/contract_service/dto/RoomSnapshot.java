package com.azus.contract_service.dto;

import java.math.BigDecimal;

public record RoomSnapshot(Long id, String roomNumber, String roomType, Integer capacity, BigDecimal price, String status) { }
