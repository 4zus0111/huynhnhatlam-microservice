package com.azus.tenant_service.repository;

import com.azus.tenant_service.entity.Tenant;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TenantRepository extends JpaRepository<Tenant, Long> {
    boolean existsByPhone(String phone);
}
