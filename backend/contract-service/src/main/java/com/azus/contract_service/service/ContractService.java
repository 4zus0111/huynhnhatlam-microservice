package com.azus.contract_service.service;

import com.azus.contract_service.dto.ContractRequest;
import com.azus.contract_service.dto.ContractResponse;
import java.util.List;

public interface ContractService {
    List<ContractResponse> getAll();
    ContractResponse getById(Long id);
    ContractResponse create(ContractRequest request);
    ContractResponse update(Long id, ContractRequest request);
    void delete(Long id);
}
