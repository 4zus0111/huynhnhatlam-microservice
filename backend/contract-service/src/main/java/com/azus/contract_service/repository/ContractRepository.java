package com.azus.contract_service.repository;

import com.azus.contract_service.entity.RentalContract;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface ContractRepository extends JpaRepository<RentalContract, Long> {
    boolean existsByRoomIdAndStatusIgnoreCase(Long roomId, String status);
    Optional<RentalContract> findFirstByRoomIdAndStatusIgnoreCase(Long roomId, String status);
}
