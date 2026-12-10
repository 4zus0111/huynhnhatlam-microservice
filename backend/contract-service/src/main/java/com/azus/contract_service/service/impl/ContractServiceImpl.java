package com.azus.contract_service.service.impl;

import com.azus.contract_service.dto.ContractRequest;
import com.azus.contract_service.dto.ContractResponse;
import com.azus.contract_service.dto.RoomSnapshot;
import com.azus.contract_service.dto.TenantSnapshot;
import com.azus.contract_service.entity.RentalContract;
import com.azus.contract_service.config.RabbitConfig;
import com.azus.contract_service.messaging.RentalEvent;
import com.azus.contract_service.repository.ContractRepository;
import com.azus.contract_service.service.ContractService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.amqp.AmqpException;
import org.springframework.amqp.core.Message;
import org.springframework.amqp.core.MessageProperties;
import org.springframework.amqp.core.MessageBuilder;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.ObjectMapper;
import java.time.Instant;
import java.util.UUID;
import org.springframework.web.server.ResponseStatusException;
import java.util.List;

@Service
public class ContractServiceImpl implements ContractService {
    private final ContractRepository repository;
    private final RabbitTemplate rabbitTemplate;
    private final ObjectMapper objectMapper;
    private final RestClient roomClient;
    private final RestClient tenantClient;

    public ContractServiceImpl(ContractRepository repository, RabbitTemplate rabbitTemplate, ObjectMapper objectMapper,
                               RestClient.Builder restClientBuilder,
                               @Value("${services.room.url}") String roomUrl,
                               @Value("${services.tenant.url}") String tenantUrl) {
        this.repository = repository;
        this.rabbitTemplate = rabbitTemplate;
        this.objectMapper = objectMapper;
        this.roomClient = restClientBuilder.clone().baseUrl(roomUrl).build();
        this.tenantClient = restClientBuilder.clone().baseUrl(tenantUrl).build();
    }

    private ContractResponse toResponse(RentalContract contract) {
        return ContractResponse.builder().id(contract.getId()).roomId(contract.getRoomId())
                .tenantId(contract.getTenantId()).startDate(contract.getStartDate()).endDate(contract.getEndDate())
                .monthlyRent(contract.getMonthlyRent()).deposit(contract.getDeposit()).status(contract.getStatus()).build();
    }
    private RentalContract find(Long id) {
        return repository.findById(id).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, "Rental contract not found"));
    }
    private RoomSnapshot room(Long id) {
        try {
            return roomClient.get().uri("/rooms/{id}", id).retrieve().body(RoomSnapshot.class);
        } catch (HttpClientErrorException.NotFound ex) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Room not found", ex);
        } catch (RestClientException ex) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Room service is unavailable", ex);
        }
    }
    private void validateReferences(ContractRequest request, boolean requireAvailable) {
        RoomSnapshot room = room(request.getRoomId());
        try {
            tenantClient.get().uri("/tenants/{id}", request.getTenantId()).retrieve().body(TenantSnapshot.class);
        } catch (HttpClientErrorException.NotFound ex) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Tenant not found", ex);
        } catch (RestClientException ex) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Tenant service is unavailable", ex);
        }
        if (requireAvailable && (room == null || !"AVAILABLE".equalsIgnoreCase(room.status()))) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Room is not available for a new contract");
        }
    }
    private RentalContract fromRequest(ContractRequest request, RentalContract contract) {
        contract.setRoomId(request.getRoomId());
        contract.setTenantId(request.getTenantId());
        contract.setStartDate(request.getStartDate());
        contract.setEndDate(request.getEndDate());
        contract.setMonthlyRent(request.getMonthlyRent());
        contract.setDeposit(request.getDeposit());
        return contract;
    }
    @Override @Transactional(readOnly = true)
    public List<ContractResponse> getAll() { return repository.findAll().stream().map(this::toResponse).toList(); }
    @Override @Transactional(readOnly = true)
    public ContractResponse getById(Long id) { return toResponse(find(id)); }
    @Override
    public ContractResponse create(ContractRequest request) {
        validateReferences(request, true);
        if (repository.existsByRoomIdAndStatusIgnoreCase(request.getRoomId(), "ACTIVE")) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Room already has an active contract");
        }
        RentalContract newContract = fromRequest(request, new RentalContract());
        newContract.setStatus("ACTIVE");
        RentalContract saved = repository.save(newContract);
        try {
            roomClient.patch().uri("/rooms/{id}/status", saved.getRoomId())
                    .body(new RoomStatus("OCCUPIED")).retrieve().toBodilessEntity();
        } catch (RestClientException ex) {
            repository.delete(saved);
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Could not reserve room", ex);
        }
        try {
            publish(saved, RabbitConfig.CONTRACT_CREATED);
        } catch (JacksonException | AmqpException ex) {
            try {
                roomClient.patch().uri("/rooms/{id}/status", saved.getRoomId())
                        .body(new RoomStatus("AVAILABLE")).retrieve().toBodilessEntity();
            } catch (RestClientException ignored) {
                // The original failure is returned; operations can reconcile the room from its contract.
            }
            repository.delete(saved);
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Could not publish contract event", ex);
        }
        return toResponse(saved);
    }
    @Override
    public ContractResponse update(Long id, ContractRequest request) {
        RentalContract current = find(id);
        validateReferences(request, false);
        if (!current.getRoomId().equals(request.getRoomId()) || !current.getTenantId().equals(request.getTenantId())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Room and tenant cannot be changed on an existing contract");
        }
        return toResponse(repository.save(fromRequest(request, current)));
    }
    @Override
    public void delete(Long id) {
        RentalContract contract = find(id);
        if ("ACTIVE".equalsIgnoreCase(contract.getStatus())) {
            try {
                roomClient.patch().uri("/rooms/{id}/status", contract.getRoomId())
                        .body(new RoomStatus("AVAILABLE")).retrieve().toBodilessEntity();
            } catch (RestClientException ex) {
                throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Could not release room", ex);
            }
            contract.setStatus("TERMINATED");
            repository.save(contract);
            try {
                publish(contract, RabbitConfig.CONTRACT_TERMINATED);
            } catch (JacksonException | AmqpException ex) {
                throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Could not publish contract termination event", ex);
            }
        }
    }
    private void publish(RentalContract contract, String routingKey) throws JacksonException {
        RentalEvent event = new RentalEvent(UUID.randomUUID(), contract.getId(), contract.getRoomId(), contract.getTenantId(), Instant.now());
        Message message = MessageBuilder.withBody(objectMapper.writeValueAsBytes(event))
                .setContentType(MessageProperties.CONTENT_TYPE_JSON)
                .build();
        rabbitTemplate.send(RabbitConfig.EXCHANGE, routingKey, message);
    }
    private record RoomStatus(String status) { }
}
