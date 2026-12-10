package com.azus.tenant_service.entity;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.util.UUID;

@Entity
@Table(name = "processed_contract_events")
public class ProcessedContractEvent {
    @Id
    private UUID eventId;

    protected ProcessedContractEvent() { }

    public ProcessedContractEvent(UUID eventId) { this.eventId = eventId; }
}
