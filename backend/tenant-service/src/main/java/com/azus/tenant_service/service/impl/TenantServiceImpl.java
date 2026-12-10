package com.azus.tenant_service.service.impl;

import com.azus.tenant_service.dto.TenantRequest;
import com.azus.tenant_service.dto.TenantResponse;
import com.azus.tenant_service.entity.Tenant;
import com.azus.tenant_service.repository.TenantRepository;
import com.azus.tenant_service.service.TenantService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class TenantServiceImpl implements TenantService {
    private final TenantRepository repository;

    private TenantResponse toResponse(Tenant tenant) {
        return TenantResponse.builder().id(tenant.getId()).fullName(tenant.getFullName())
                .phone(tenant.getPhone()).email(tenant.getEmail())
                .identityNumber(tenant.getIdentityNumber()).address(tenant.getAddress())
                .activeContractCount(tenant.getActiveContractCount()).build();
    }

    private Tenant find(Long id) {
        return repository.findById(id).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy người thuê: " + id));
    }

    private void validate(TenantRequest request) {
        if (request == null || request.getFullName() == null || request.getFullName().isBlank()
                || request.getPhone() == null || request.getPhone().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Họ tên và số điện thoại là bắt buộc");
        }
    }

    @Override @Transactional(readOnly = true)
    public List<TenantResponse> getAll() {
        return repository.findAll().stream().map(this::toResponse).toList();
    }

    @Override @Transactional(readOnly = true)
    public TenantResponse getById(Long id) { return toResponse(find(id)); }

    @Override
    public TenantResponse create(TenantRequest request) {
        validate(request);
        if (repository.existsByPhone(request.getPhone())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Số điện thoại đã được đăng ký");
        }
        return toResponse(repository.save(Tenant.builder().fullName(request.getFullName().trim())
                .phone(request.getPhone().trim()).email(request.getEmail())
                .identityNumber(request.getIdentityNumber()).address(request.getAddress()).build()));
    }

    @Override
    public TenantResponse update(Long id, TenantRequest request) {
        validate(request);
        Tenant tenant = find(id);
        String phone = request.getPhone().trim();
        if (!tenant.getPhone().equals(phone) && repository.existsByPhone(phone)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Số điện thoại đã được đăng ký");
        }
        tenant.setFullName(request.getFullName().trim());
        tenant.setPhone(phone);
        tenant.setEmail(request.getEmail());
        tenant.setIdentityNumber(request.getIdentityNumber());
        tenant.setAddress(request.getAddress());
        return toResponse(repository.save(tenant));
    }

    @Override
    public void delete(Long id) { repository.delete(find(id)); }
}
