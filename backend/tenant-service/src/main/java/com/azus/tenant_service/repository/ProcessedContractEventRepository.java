package com.azus.tenant_service.repository;

import com.azus.tenant_service.entity.ProcessedContractEvent;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.UUID;

public interface ProcessedContractEventRepository extends JpaRepository<ProcessedContractEvent, UUID> { }
