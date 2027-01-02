package com.backline.equipment.web;

import com.backline.common.security.CurrentUser;
import com.backline.common.web.dto.PageResponse;
import com.backline.equipment.domain.Equipment;
import com.backline.equipment.domain.EquipmentType;
import com.backline.equipment.domain.OwnershipStatus;
import com.backline.equipment.service.EquipmentCoverProvider;
import com.backline.equipment.service.EquipmentData;
import com.backline.equipment.service.EquipmentResult;
import com.backline.equipment.service.EquipmentService;
import com.backline.equipment.service.StringDetailsData;
import com.backline.equipment.web.dto.CreateEquipmentRequest;
import com.backline.equipment.web.dto.EquipmentFields;
import com.backline.equipment.web.dto.EquipmentResponse;
import com.backline.equipment.web.dto.EquipmentSummaryResponse;
import com.backline.equipment.web.dto.StatusChangeRequest;
import com.backline.equipment.web.dto.StringDetailsRequest;
import com.backline.equipment.web.dto.UpdateEquipmentRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.net.URI;
import java.util.Map;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

@RestController
@RequestMapping("/api/v1/equipment")
public class EquipmentController {

    private static final int MAX_PAGE = 10_000;
    private static final String SORT_PATTERN = "(createdAt|brand|model|manufactureYear|acquisitionDate),(asc|desc)";

    private final EquipmentService service;
    private final EquipmentCoverProvider covers;
    private final CurrentUser currentUser;

    public EquipmentController(EquipmentService service, EquipmentCoverProvider covers, CurrentUser currentUser) {
        this.service = service;
        this.covers = covers;
        this.currentUser = currentUser;
    }

    @PostMapping
    public ResponseEntity<EquipmentResponse> create(@Valid @RequestBody CreateEquipmentRequest request) {
        EquipmentResponse body = toResponse(service.create(currentUser.id(), toData(request)));
        URI location = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{id}")
                .buildAndExpand(body.id())
                .toUri();
        return ResponseEntity.created(location).body(body);
    }

    @GetMapping
    public PageResponse<EquipmentSummaryResponse> list(
            @RequestParam(name = "type", required = false) EquipmentType type,
            @RequestParam(name = "status", required = false) OwnershipStatus status,
            @RequestParam(name = "q", required = false) @Size(max = 100) String q,
            @RequestParam(name = "page", defaultValue = "0") @Min(0) @Max(MAX_PAGE) int page,
            @RequestParam(name = "size", defaultValue = "20") @Min(1) @Max(100) int size,
            @RequestParam(name = "sort", defaultValue = "createdAt,desc") @Pattern(regexp = SORT_PATTERN) String sort) {
        PageRequest pageable = PageRequest.of(page, size, toSort(sort));
        Page<Equipment> result = service.list(currentUser.id(), type, status, q, pageable);
        Map<UUID, UUID> coverPhotoIds = covers.findCoverPhotoIds(
                currentUser.id(), result.map(Equipment::getId).getContent());
        return PageResponse.from(result, item -> EquipmentSummaryResponse.from(item, coverPhotoIds.get(item.getId())));
    }

    @GetMapping("/{id}")
    public EquipmentResponse get(@PathVariable("id") UUID id) {
        return toResponse(service.get(currentUser.id(), id));
    }

    @PutMapping("/{id}")
    public EquipmentResponse update(@PathVariable("id") UUID id, @Valid @RequestBody UpdateEquipmentRequest request) {
        return toResponse(service.update(currentUser.id(), id, request.version(), toData(request)));
    }

    @PatchMapping("/{id}/status")
    public EquipmentResponse changeStatus(
            @PathVariable("id") UUID id, @Valid @RequestBody StatusChangeRequest request) {
        return toResponse(service.changeStatus(currentUser.id(), id, request.version(), request.status()));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable("id") UUID id) {
        service.delete(currentUser.id(), id);
    }

    private static Sort toSort(String sort) {
        String[] parts = sort.split(",");
        return Sort.by(Sort.Direction.fromString(parts[1]), parts[0]).and(Sort.by(Sort.Direction.DESC, "id"));
    }

    private static EquipmentResponse toResponse(EquipmentResult result) {
        return EquipmentResponse.from(
                result.equipment(),
                result.details(),
                result.warnings().stream().map(Enum::name).toList());
    }

    private static EquipmentData toData(EquipmentFields request) {
        return new EquipmentData(
                request.equipmentType(),
                request.brand(),
                request.model(),
                request.serialNumber(),
                request.manufactureYear(),
                request.countryOfManufacture(),
                request.color(),
                request.modifications(),
                request.distinguishingMarks(),
                request.weightKg(),
                request.acquisitionType(),
                request.acquisitionDate(),
                request.acquisitionValue(),
                request.acquisitionCurrency(),
                request.acquisitionCondition(),
                request.invoiceNumber(),
                request.physicalCondition(),
                request.usualLocation(),
                request.hasCase(),
                request.caseNotes(),
                request.notes(),
                toData(request.stringDetails()));
    }

    private static StringDetailsData toData(StringDetailsRequest details) {
        if (details == null) {
            return null;
        }
        return new StringDetailsData(
                details.numberOfStrings(), details.handedness(), details.finishType(), details.finishNotes());
    }
}
