package com.azus.contract_service.repository;

import com.azus.contract_service.entity.RentalContract;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ContractRepository extends JpaRepository<RentalContract, Long> { }
