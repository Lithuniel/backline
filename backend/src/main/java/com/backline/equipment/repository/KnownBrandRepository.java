package com.backline.equipment.repository;

import com.backline.equipment.domain.KnownBrand;
import java.util.List;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;
import org.springframework.data.repository.query.Param;

public interface KnownBrandRepository extends Repository<KnownBrand, Integer> {

    List<KnownBrand> findAllByOrderByNameAsc();

    @Query("""
            select b.name from KnownBrand b
            where lower(b.name) like :pattern escape '!'
            order by b.name
            """)
    List<String> findNamesLike(@Param("pattern") String pattern);
}
