package com.backline.architecture;

import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.classes;
import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.noClasses;
import static com.tngtech.archunit.library.dependencies.SlicesRuleDefinition.slices;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.backline.common.error.ApiException;
import com.tngtech.archunit.core.domain.JavaClass;
import com.tngtech.archunit.core.domain.JavaClasses;
import com.tngtech.archunit.core.importer.ClassFileImporter;
import com.tngtech.archunit.core.importer.ImportOption;
import com.tngtech.archunit.lang.ArchCondition;
import com.tngtech.archunit.lang.ArchRule;
import com.tngtech.archunit.lang.ConditionEvents;
import com.tngtech.archunit.lang.SimpleConditionEvent;
import java.util.Arrays;
import java.util.List;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.data.repository.Repository;

class ArchitectureTest {

    private static final String BASE_PACKAGE = "com.backline";

    private static final List<String> FEATURES = List.of(
            "counterparty",
            "equipment",
            "transfer",
            "media",
            "document",
            "insurance",
            "storage",
            "demo",
            "exchange",
            "dashboard");

    private static final JavaClasses CLASSES = new ClassFileImporter()
            .withImportOption(new ImportOption.DoNotIncludeTests())
            .importPackages(BASE_PACKAGE);

    private static final ArchCondition<JavaClass> FILTER_BY_OWNER =
            new ArchCondition<>("filter every method by userId") {
                @Override
                public void check(JavaClass repository, ConditionEvents events) {
                    repository.getMethods().stream()
                            .filter(method -> !method.getName().startsWith("save"))
                            .filter(method -> !method.getName().contains("UserId"))
                            .forEach(method -> events.add(SimpleConditionEvent.violated(
                                    method, method.getFullName() + " does not filter by userId")));
                }
            };

    private static final ArchRule OWNED_REPOSITORIES = classes()
            .that()
            .areInterfaces()
            .and()
            .areAssignableTo(Repository.class)
            .and()
            .resideOutsideOfPackage("com.backline.account..")
            .and()
            .doNotHaveSimpleName("KnownBrandRepository")
            .and()
            .doNotHaveSimpleName("ExchangeRateRepository")
            .should(FILTER_BY_OWNER)
            .allowEmptyShould(true);

    @Test
    @DisplayName("It keeps controllers away from repositories")
    void testWebDoesNotUseRepository() {
        noClasses()
                .that()
                .resideInAPackage("..web..")
                .should()
                .dependOnClassesThat()
                .resideInAPackage("..repository..")
                .allowEmptyShould(true)
                .check(CLASSES);
    }

    @Test
    @DisplayName("It keeps services independent of the web layer")
    void testServiceDoesNotUseWeb() {
        noClasses()
                .that()
                .resideInAPackage("..service..")
                .should()
                .dependOnClassesThat()
                .resideInAPackage("..web..")
                .allowEmptyShould(true)
                .check(CLASSES);
    }

    @Test
    @DisplayName("It keeps the domain independent of every other layer")
    void testDomainDoesNotDependOnLayers() {
        noClasses()
                .that()
                .resideInAPackage("..domain..")
                .should()
                .dependOnClassesThat()
                .resideInAnyPackage("..web..", "..service..", "..repository..")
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
        classes()
                .that()
                .areAssignableTo(ApiException.class)
                .and()
                .resideOutsideOfPackage("com.backline.common..")
                .should()
                .resideInAPackage("..service.exception..")
                .allowEmptyShould(true)
                .check(CLASSES);
    }

    @Test
    @DisplayName("It keeps request and response DTOs in web.dto")
    void testDtoPackage() {
        classes()
                .that()
                .haveSimpleNameEndingWith("Request")
                .or()
                .haveSimpleNameEndingWith("Response")
                .should()
                .resideInAPackage("..web.dto..")
                .allowEmptyShould(true)
                .check(CLASSES);
    }

    @Test
    @DisplayName("It filters owned repositories by userId")
    void testOwnedRepositories() {
        OWNED_REPOSITORIES.check(CLASSES);
    }

    @Test
    @DisplayName("It catches a repository without userId")
    void testLeakyRepositoryFails() {
        JavaClasses fixture = new ClassFileImporter().importPackages(BASE_PACKAGE + ".architecture.fixture");

        AssertionError error = assertThrows(AssertionError.class, () -> OWNED_REPOSITORIES.check(fixture));

        assertTrue(error.getMessage().contains("findById"));
        assertFalse(error.getMessage().contains("save("));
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
    @DisplayName("It lets demo depend only on account, equipment and media")
    void testDemoDependencies() {
        onlyDependsOn("demo", "account", "equipment", "media");
    }

    @Test
    @DisplayName("It keeps exchange independent of other features")
    void testExchangeDependencies() {
        onlyDependsOn("exchange");
    }

    @Test
    @DisplayName("It lets dashboard depend only on equipment and exchange")
    void testDashboardDependencies() {
        onlyDependsOn("dashboard", "equipment", "exchange");
    }

    @Test
    @DisplayName("It keeps every package independent of demo")
    void testNothingDependsOnDemo() {
        noClasses()
                .that()
                .resideOutsideOfPackage("com.backline.demo..")
                .should()
                .dependOnClassesThat()
                .resideInAPackage("com.backline.demo..")
                .check(CLASSES);
    }

    @Test
    @DisplayName("It has no cycles between feature packages")
    void testNoCyclesBetweenFeatures() {
        slices().matching("com.backline.(*)..")
                .should()
                .beFreeOfCycles()
                .allowEmptyShould(true)
                .check(CLASSES);
    }

    @Test
    @DisplayName("It catches storage depending on a feature")
    void testStorageDependencyFails() {
        JavaClasses fixture = new ClassFileImporter().importPackages(BASE_PACKAGE + ".storage.fixture");

        AssertionError error = assertThrows(
                AssertionError.class, () -> dependencyRule("storage").check(fixture));

        assertTrue(error.getMessage().contains("StorageUsingEquipment"));
    }

    private static void onlyDependsOn(String feature, String... allowed) {
        dependencyRule(feature, allowed).check(CLASSES);
    }

    private static ArchRule dependencyRule(String feature, String... allowed) {
        List<String> allowedFeatures = Arrays.asList(allowed);
        String[] forbidden = FEATURES.stream()
                .filter(other -> !other.equals(feature) && !allowedFeatures.contains(other))
                .map(other -> BASE_PACKAGE + "." + other + "..")
                .toArray(String[]::new);
        return noClasses()
                .that()
                .resideInAPackage(BASE_PACKAGE + "." + feature + "..")
                .should()
                .dependOnClassesThat()
                .resideInAnyPackage(forbidden)
                .allowEmptyShould(true);
    }
}
