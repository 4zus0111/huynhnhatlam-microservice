package com.azus.contract_service.service.impl;

import com.azus.contract_service.dto.ContractRequest;
import com.azus.contract_service.dto.ContractResponse;
import com.azus.contract_service.entity.RentalContract;
import com.azus.contract_service.repository.ContractRepository;
import com.azus.contract_service.service.ContractService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import java.util.List;

@Service @RequiredArgsConstructor @Transactional
public class ContractServiceImpl implements ContractService {
    private final ContractRepository repository;

    private ContractResponse toResponse(RentalContract contract) {
        return ContractResponse.builder().id(contract.getId()).roomId(contract.getRoomId())
                .tenantId(contract.getTenantId()).startDate(contract.getStartDate()).endDate(contract.getEndDate())
                .monthlyRent(contract.getMonthlyRent()).deposit(contract.getDeposit()).status(contract.getStatus()).build();
    }
    private RentalContract find(Long id) {
        return repository.findById(id).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy hợp đồng: " + id));
    }
    private void validate(ContractRequest request) {
        if (request == null || request.getRoomId() == null || request.getRoomId() < 1
                || request.getTenantId() == null || request.getTenantId() < 1
                || request.getStartDate() == null || request.getMonthlyRent() == null
                || request.getMonthlyRent().signum() < 0
                || (request.getDeposit() != null && request.getDeposit().signum() < 0)
                || (request.getEndDate() != null && request.getEndDate().isBefore(request.getStartDate()))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Thông tin hợp đồng không hợp lệ");
        }
    }
    private RentalContract fromRequest(ContractRequest request, RentalContract contract) {
        contract.setRoomId(request.getRoomId());
        contract.setTenantId(request.getTenantId());
        contract.setStartDate(request.getStartDate());
        contract.setEndDate(request.getEndDate());
        contract.setMonthlyRent(request.getMonthlyRent());
        contract.setDeposit(request.getDeposit());
        contract.setStatus(request.getStatus() == null || request.getStatus().isBlank() ? "ACTIVE" : request.getStatus().trim());
        return contract;
    }
    @Override @Transactional(readOnly = true)
    public List<ContractResponse> getAll() { return repository.findAll().stream().map(this::toResponse).toList(); }
    @Override @Transactional(readOnly = true)
    public ContractResponse getById(Long id) { return toResponse(find(id)); }
    @Override
    public ContractResponse create(ContractRequest request) {
        validate(request);
        return toResponse(repository.save(fromRequest(request, new RentalContract())));
    }
    @Override
    public ContractResponse update(Long id, ContractRequest request) {
        validate(request);
        return toResponse(repository.save(fromRequest(request, find(id))));
    }
    @Override
    public void delete(Long id) { repository.delete(find(id)); }
}
