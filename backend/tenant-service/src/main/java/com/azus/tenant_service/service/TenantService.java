package com.azus.tenant_service.service;

import com.azus.tenant_service.dto.TenantRequest;
import com.azus.tenant_service.dto.TenantResponse;
import java.util.List;

public interface TenantService {
    List<TenantResponse> getAll();
    TenantResponse getById(Long id);
    TenantResponse create(TenantRequest request);
    TenantResponse update(Long id, TenantRequest request);
    void delete(Long id);
}
