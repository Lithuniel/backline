package com.backline.demo;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.backline.demo.DemoInstrument.DemoPhoto;
import com.backline.equipment.service.EquipmentData;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.stream.Stream;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.core.io.Resource;
import org.springframework.core.io.support.PathMatchingResourcePatternResolver;

class DemoContentTest {

    private final DemoContent content = new DemoContent();

    @Test
    @DisplayName("It has instruments with a unique name and several photos each")
    void testInstruments() throws IOException {
        List<DemoInstrument> instruments = content.instruments();

        assertFalse(instruments.isEmpty());
        assertTrue(instruments.stream().allMatch(item -> item.photos().size() >= 2));
        assertEquals(
                instruments.size(),
                instruments.stream().map(DemoInstrument::key).distinct().count());
    }

    @Test
    @DisplayName("It uses only made-up serial numbers")
    void testSerialNumbers() throws IOException {
        for (DemoInstrument item : content.instruments()) {
            assertTrue(item.equipment().serialNumber().matches("DEMO-\\d{4}"), item.key());
        }
    }

    @Test
    @DisplayName("It tells how and when every instrument was acquired")
    void testAcquisition() throws IOException {
        for (DemoInstrument item : content.instruments()) {
            EquipmentData data = item.equipment();

            assertNotNull(data.acquisitionType(), item.key());
            assertNotNull(data.acquisitionValue(), item.key());
            assertTrue(data.acquisitionDate().getYear() >= data.manufactureYear(), item.key());
        }
    }

    @Test
    @DisplayName("It tells the weight and the finish of every instrument")
    void testDetails() throws IOException {
        for (DemoInstrument item : content.instruments()) {
            EquipmentData data = item.equipment();

            assertNotNull(data.weightKg(), item.key());
            assertNotNull(data.stringDetails().finishType(), item.key());
        }
    }

    @Test
    @DisplayName("It uses only made-up invoice numbers")
    void testInvoiceNumbers() throws IOException {
        for (DemoInstrument item : content.instruments()) {
            String invoice = item.equipment().invoiceNumber();

            assertTrue(invoice == null || invoice.matches("DEMO-F-\\d{4}"), item.key());
        }
    }

    @Test
    @DisplayName("It uses every photo file exactly once")
    void testPhotoFiles() throws IOException {
        Resource[] files = new PathMatchingResourcePatternResolver().getResources("classpath*:demo/photos/*");

        List<String> available =
                Stream.of(files).map(Resource::getFilename).sorted().toList();

        assertEquals(available, photoNames().sorted().toList());
    }

    @Test
    @DisplayName("It ships photos without EXIF metadata")
    void testNoMetadata() throws IOException {
        for (String file : photoNames().toList()) {
            String bytes = new String(content.photo(file), StandardCharsets.ISO_8859_1);

            assertFalse(bytes.contains("Exif\0"), file);
            assertFalse(bytes.contains("http://ns.adobe.com/xap/"), file);
        }
    }

    private Stream<String> photoNames() throws IOException {
        return content.instruments().stream()
                .flatMap(item -> item.photos().stream())
                .map(DemoPhoto::file);
    }
}
