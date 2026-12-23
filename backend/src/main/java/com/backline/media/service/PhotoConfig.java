package com.backline.media.service;

import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
@EnableConfigurationProperties(PhotoProperties.class)
public class PhotoConfig {

    @Bean
    public ImageInspector imageInspector(PhotoProperties properties) {
        return new ImageInspector(properties.maxPixels());
    }

    @Bean
    public ImageProcessor imageProcessor(PhotoProperties properties) {
        return new ImageProcessor(properties.jpegQuality(), properties.fullSize(), properties.thumbnailSize());
    }
}
