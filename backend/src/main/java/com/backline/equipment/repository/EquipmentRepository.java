package com.backline.equipment.repository;

import com.backline.equipment.domain.Acquisition;
import com.backline.equipment.domain.Equipment;
import com.backline.equipment.domain.EquipmentType;
import com.backline.equipment.domain.OwnershipStatus;
import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;
import org.springframework.data.repository.query.Param;

public interface EquipmentRepository extends Repository<Equipment, UUID> {

    Equipment save(Equipment equipment);

    Equipment saveAndFlush(Equipment equipment);

    Optional<Equipment> findByIdAndUserId(UUID id, UUID userId);

    long countByUserId(UUID userId);

    boolean existsByIdAndUserId(UUID id, UUID userId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select e from Equipment e where e.id = :id and e.userId = :userId")
    Optional<Equipment> findByIdAndUserIdForUpdate(@Param("id") UUID id, @Param("userId") UUID userId);

    @Query("""
            select e from Equipment e
            where e.userId = :userId
              and (:type is null or e.equipmentType = :type)
              and (:status is null or e.ownershipStatus = :status)
              and (:pattern is null
                   or lower(e.brand) like :pattern escape '!'
                   or lower(e.model) like :pattern escape '!')
            """)
    Page<Equipment> findPageByUserId(
            @Param("userId") UUID userId,
            @Param("type") EquipmentType type,
            @Param("status") OwnershipStatus status,
            @Param("pattern") String pattern,
            Pageable pageable);

    boolean existsByUserIdAndBrandAndSerialNumber(UUID userId, String brand, String serialNumber);

    boolean existsByUserIdAndBrandAndSerialNumberAndIdNot(UUID userId, String brand, String serialNumber, UUID id);

    @Query("""
            select distinct e.brand from Equipment e
            where e.userId = :userId
              and lower(e.brand) like :pattern escape '!'
            order by e.brand
            """)
    List<String> findBrandsByUserId(@Param("userId") UUID userId, @Param("pattern") String pattern);

    @Query("""
            select new com.backline.equipment.domain.Acquisition(
                e.equipmentType, e.acquisitionDate, e.acquisitionValue, e.acquisitionCurrency)
            from Equipment e
            where e.userId = :userId and e.ownershipStatus = :status
            """)
    List<Acquisition> findAcquisitionsByUserId(@Param("userId") UUID userId, @Param("status") OwnershipStatus status);

    long deleteByIdAndUserId(UUID id, UUID userId);
}
