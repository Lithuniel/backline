package com.backline.media.service;

import java.io.InputStream;

public record PhotoFile(String contentType, InputStream content) {}
