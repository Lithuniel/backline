package com.backline.demo;

import java.io.IOException;
import java.io.InputStream;
import java.util.List;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.DeserializationFeature;
import tools.jackson.databind.json.JsonMapper;

@Component
class DemoContent {

    private static final String FOLDER = "demo/";
    private static final JsonMapper JSON = JsonMapper.builder()
            .enable(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES)
            .build();

    List<DemoInstrument> instruments() throws IOException {
        try (InputStream input = open("instruments.json")) {
            return JSON.readValue(input, new TypeReference<>() {});
        }
    }

    byte[] photo(String file) throws IOException {
        try (InputStream input = open("photos/" + file)) {
            return input.readAllBytes();
        }
    }

    private static InputStream open(String path) throws IOException {
        return new ClassPathResource(FOLDER + path).getInputStream();
    }
}
