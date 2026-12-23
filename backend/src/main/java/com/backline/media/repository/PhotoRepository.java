package com.backline.media.repository;

import com.backline.media.domain.Photo;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;
import org.springframework.data.repository.query.Param;

public interface PhotoRepository extends Repository<Photo, UUID> {

    Photo save(Photo photo);

    @Query("""
            select p from Photo p
            join Equipment e on e.id = p.equipmentId
            where p.equipmentId = :equipmentId
              and e.userId = :userId
            order by p.sortOrder, p.createdAt, p.id
            """)
    List<Photo> findAllByEquipmentIdAndUserId(@Param("equipmentId") UUID equipmentId, @Param("userId") UUID userId);

    @Query("""
            select count(p) from Photo p
            join Equipment e on e.id = p.equipmentId
            where p.equipmentId = :equipmentId
              and e.userId = :userId
            """)
    long countByEquipmentIdAndUserId(@Param("equipmentId") UUID equipmentId, @Param("userId") UUID userId);

    @Query("""
            select p from Photo p
            join Equipment e on e.id = p.equipmentId
            where p.id = :id
              and p.equipmentId = :equipmentId
              and e.userId = :userId
            """)
    Optional<Photo> findByIdAndEquipmentIdAndUserId(
            @Param("id") UUID id, @Param("equipmentId") UUID equipmentId, @Param("userId") UUID userId);

    @Query("""
            select max(p.sortOrder) from Photo p
            join Equipment e on e.id = p.equipmentId
            where p.equipmentId = :equipmentId
              and e.userId = :userId
            """)
    Optional<Integer> findMaxSortOrderByEquipmentIdAndUserId(
            @Param("equipmentId") UUID equipmentId, @Param("userId") UUID userId);

    @Modifying
    @Query("""
            delete from Photo p
            where p.id = :id
              and p.equipmentId = :equipmentId
              and p.equipmentId in (select e.id from Equipment e where e.userId = :userId)
            """)
    int deleteByIdAndEquipmentIdAndUserId(
            @Param("id") UUID id, @Param("equipmentId") UUID equipmentId, @Param("userId") UUID userId);

    @Query("""
            select new com.backline.media.repository.PhotoCover(p.equipmentId, p.id) from Photo p
            join Equipment e on e.id = p.equipmentId
            where p.equipmentId in :equipmentIds
              and e.userId = :userId
            order by p.equipmentId, p.sortOrder, p.createdAt, p.id
            """)
    List<PhotoCover> findCoversByEquipmentIdInAndUserId(
            @Param("equipmentIds") Collection<UUID> equipmentIds, @Param("userId") UUID userId);
}
