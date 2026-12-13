package com.backline.architecture;

import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.classes;
import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.noClasses;
import static com.tngtech.archunit.library.dependencies.SlicesRuleDefinition.slices;

import com.backline.common.error.ApiException;
import com.tngtech.archunit.core.domain.JavaClasses;
import com.tngtech.archunit.core.importer.ClassFileImporter;
import com.tngtech.archunit.core.importer.ImportOption;
import java.util.Arrays;
import java.util.List;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

class ArchitectureTest {

    private static final String BASE_PACKAGE = "com.backline";

    private static final List<String> FEATURES = List.of(
            "counterparty", "equipment", "transfer", "media", "document", "insurance", "storage");

    private static final JavaClasses CLASSES = new ClassFileImporter()
            .withImportOption(new ImportOption.DoNotIncludeTests())
            .importPackages(BASE_PACKAGE);

    @Test
    @DisplayName("It keeps controllers away from repositories")
    void testWebDoesNotUseRepository() {
        noClasses().that().resideInAPackage("..web..")
                .should().dependOnClassesThat().resideInAPackage("..repository..")
                .allowEmptyShould(true)
                .check(CLASSES);
    }

    @Test
    @DisplayName("It keeps services independent of the web layer")
    void testServiceDoesNotUseWeb() {
        noClasses().that().resideInAPackage("..service..")
                .should().dependOnClassesThat().resideInAPackage("..web..")
                .allowEmptyShould(true)
                .check(CLASSES);
    }

    @Test
    @DisplayName("It keeps the domain independent of every other layer")
    void testDomainDoesNotDependOnLayers() {
        noClasses().that().resideInAPackage("..domain..")
                .should().dependOnClassesThat().resideInAnyPackage("..web..", "..service..", "..repository..")
                .allowEmptyShould(true)
                .check(CLASSES);
    }

    @Test
    @DisplayName("It keeps account independent of other features")
    void testAccountDependencies() {
        onlyDependsOn("account");
    }

    @Test
    @DisplayName("It keeps feature exceptions in service.exception")
    void testExceptionPackage() {
        classes().that().areAssignableTo(ApiException.class)
                .and().resideOutsideOfPackage("com.backline.common..")
                .should().resideInAPackage("..service.exception..")
                .allowEmptyShould(true)
                .check(CLASSES);
    }

    @Test
    @DisplayName("It keeps request and response DTOs in web.dto")
    void testDtoPackage() {
        classes().that().haveSimpleNameEndingWith("Request")
                .or().haveSimpleNameEndingWith("Response")
                .should().resideInAPackage("..web.dto..")
                .allowEmptyShould(true)
                .check(CLASSES);
    }

    @Test
    @DisplayName("It keeps counterparty independent of other features")
    void testCounterpartyDependencies() {
        onlyDependsOn("counterparty");
    }

    @Test
    @DisplayName("It lets equipment depend only on counterparty")
    void testEquipmentDependencies() {
        onlyDependsOn("equipment", "counterparty");
    }

    @Test
    @DisplayName("It lets transfer depend only on equipment and counterparty")
    void testTransferDependencies() {
        onlyDependsOn("transfer", "equipment", "counterparty");
    }

    @Test
    @DisplayName("It lets media depend only on equipment and storage")
    void testMediaDependencies() {
        onlyDependsOn("media", "equipment", "storage");
    }

    @Test
    @DisplayName("It lets document depend only on equipment, transfer and storage")
    void testDocumentDependencies() {
        onlyDependsOn("document", "equipment", "transfer", "storage");
    }

    @Test
    @DisplayName("It lets insurance depend only on equipment")
    void testInsuranceDependencies() {
        onlyDependsOn("insurance", "equipment");
    }

    @Test
    @DisplayName("It keeps storage independent of every feature")
    void testStorageDependencies() {
        onlyDependsOn("storage");
    }

    @Test
    @DisplayName("It has no cycles between feature packages")
    void testNoCyclesBetweenFeatures() {
        slices().matching("com.backline.(*)..")
                .should().beFreeOfCycles()
                .allowEmptyShould(true)
                .check(CLASSES);
    }

    private static void onlyDependsOn(String feature, String... allowed) {
        List<String> allowedFeatures = Arrays.asList(allowed);
        String[] forbidden = FEATURES.stream()
                .filter(other -> !other.equals(feature) && !allowedFeatures.contains(other))
                .map(other -> BASE_PACKAGE + "." + other + "..")
                .toArray(String[]::new);
        noClasses().that().resideInAPackage(BASE_PACKAGE + "." + feature + "..")
                .should().dependOnClassesThat().resideInAnyPackage(forbidden)
                .allowEmptyShould(true)
                .check(CLASSES);
    }
}
