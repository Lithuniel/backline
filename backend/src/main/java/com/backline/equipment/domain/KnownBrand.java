package com.backline.equipment.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.Immutable;

@Entity
@Immutable
@Table(name = "known_brand")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class KnownBrand {

    @Id
    private Integer id;

    @Column(nullable = false, length = 100)
    private String name;
}
