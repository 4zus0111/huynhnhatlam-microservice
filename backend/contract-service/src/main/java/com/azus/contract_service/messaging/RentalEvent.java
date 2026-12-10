package com.azus.contract_service.messaging;

import java.time.Instant;
import java.util.UUID;

public record RentalEvent(UUID eventId, Long contractId, Long roomId, Long tenantId, Instant occurredAt) { }
