package com.azus.tenant_service.messaging;

import com.azus.tenant_service.config.RabbitConfig;
import com.azus.tenant_service.entity.ProcessedContractEvent;
import com.azus.tenant_service.repository.ProcessedContractEventRepository;
import com.azus.tenant_service.repository.TenantRepository;
import tools.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.amqp.core.Message;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import java.io.IOException;

@Component
@RequiredArgsConstructor
public class ContractCreatedConsumer {
    private final ObjectMapper objectMapper;
    private final ProcessedContractEventRepository processedEvents;
    private final TenantRepository tenants;

    @RabbitListener(queues = RabbitConfig.QUEUE, autoStartup = "${app.messaging.consumer-enabled:true}")
    @Transactional
    public void consume(Message message) throws IOException {
        applyEvent(message, true);
    }

    @RabbitListener(queues = RabbitConfig.TERMINATED_QUEUE, autoStartup = "${app.messaging.consumer-enabled:true}")
    @Transactional
    public void consumeTermination(Message message) throws IOException {
        applyEvent(message, false);
    }

    private void applyEvent(Message message, boolean activated) throws IOException {
        RentalEvent event = objectMapper.readValue(message.getBody(), RentalEvent.class);
        if (event.eventId() == null || event.tenantId() == null || event.contractId() == null) {
            throw new IllegalArgumentException("Contract event is missing required fields");
        }
        if (processedEvents.existsById(event.eventId())) return;
        var tenant = tenants.findById(event.tenantId()).orElseThrow(() -> new IllegalArgumentException("Tenant not found"));
        int activeContracts = tenant.getActiveContractCount() == null ? 0 : tenant.getActiveContractCount();
        tenant.setActiveContractCount(Math.max(0, activeContracts + (activated ? 1 : -1)));
        processedEvents.save(new ProcessedContractEvent(event.eventId()));
    }
}
