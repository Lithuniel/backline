package com.backline.equipment.repository;

import com.backline.equipment.domain.KnownBrand;
import java.util.List;
import org.springframework.data.repository.Repository;

public interface KnownBrandRepository extends Repository<KnownBrand, Integer> {

    List<KnownBrand> findAllByOrderByNameAsc();
}