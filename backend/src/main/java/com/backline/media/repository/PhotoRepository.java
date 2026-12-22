package com.backline.media.repository;

import com.backline.media.domain.Photo;
import java.util.List;
import java.util.UUID;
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
}
