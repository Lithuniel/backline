package com.backline.media.service;

import com.backline.media.service.exception.UnsupportedImageException;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import javax.imageio.IIOImage;
import javax.imageio.ImageIO;
import javax.imageio.ImageWriteParam;
import javax.imageio.ImageWriter;
import javax.imageio.stream.ImageOutputStream;

public class ImageProcessor {

    private final float jpegQuality;
    private final int fullSize;
    private final int thumbnailSize;

    public ImageProcessor(float jpegQuality, int fullSize, int thumbnailSize) {
        this.jpegQuality = jpegQuality;
        this.fullSize = fullSize;
        this.thumbnailSize = thumbnailSize;
    }

    public ProcessedImage process(byte[] content, ImageFormat format) {
        BufferedImage upright = ExifOrientation.apply(decode(content), ExifOrientation.read(content));
        BufferedImage full = shrink(upright, fullSize);
        BufferedImage thumbnail = shrink(full, thumbnailSize);
        return new ProcessedImage(format, encode(full, format), encode(thumbnail, format));
    }

    private static BufferedImage decode(byte[] content) {
        try {
            BufferedImage image = ImageIO.read(new ByteArrayInputStream(content));
            if (image == null) {
                throw new UnsupportedImageException();
            }
            return image;
        } catch (IOException e) {
            throw new UnsupportedImageException();
        }
    }

    private static BufferedImage shrink(BufferedImage image, int maxSide) {
        int longSide = Math.max(image.getWidth(), image.getHeight());
        if (longSide <= maxSide) {
            return image;
        }
        int targetWidth = Math.max(1, Math.round((float) image.getWidth() * maxSide / longSide));
        int targetHeight = Math.max(1, Math.round((float) image.getHeight() * maxSide / longSide));
        BufferedImage current = image;
        while (current.getWidth() > targetWidth || current.getHeight() > targetHeight) {
            int width = Math.max(targetWidth, current.getWidth() / 2);
            int height = Math.max(targetHeight, current.getHeight() / 2);
            current = resize(current, width, height);
        }
        return current;
    }

    private static BufferedImage resize(BufferedImage image, int width, int height) {
        int type = image.getColorModel().hasAlpha() ? BufferedImage.TYPE_INT_ARGB : BufferedImage.TYPE_INT_RGB;
        BufferedImage result = new BufferedImage(width, height, type);
        Graphics2D graphics = result.createGraphics();
        try {
            graphics.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BILINEAR);
            graphics.drawImage(image, 0, 0, width, height, null);
        } finally {
            graphics.dispose();
        }
        return result;
    }

    private byte[] encode(BufferedImage image, ImageFormat format) {
        try {
            return format == ImageFormat.JPEG ? encodeJpeg(image) : encodePng(image);
        } catch (IOException e) {
            throw new IllegalStateException("Cannot encode image", e);
        }
    }

    private byte[] encodeJpeg(BufferedImage image) throws IOException {
        BufferedImage rgb = withoutAlpha(image);
        ImageWriter writer = ImageIO.getImageWritersByFormatName("jpeg").next();
        ByteArrayOutputStream bytes = new ByteArrayOutputStream();
        try (ImageOutputStream output = ImageIO.createImageOutputStream(bytes)) {
            writer.setOutput(output);
            ImageWriteParam param = writer.getDefaultWriteParam();
            param.setCompressionMode(ImageWriteParam.MODE_EXPLICIT);
            param.setCompressionQuality(jpegQuality);
            writer.write(null, new IIOImage(rgb, null, null), param);
        } finally {
            writer.dispose();
        }
        return bytes.toByteArray();
    }

    private static byte[] encodePng(BufferedImage image) throws IOException {
        ByteArrayOutputStream bytes = new ByteArrayOutputStream();
        ImageIO.write(image, "png", bytes);
        return bytes.toByteArray();
    }

    private static BufferedImage withoutAlpha(BufferedImage image) {
        if (image.getType() == BufferedImage.TYPE_INT_RGB || image.getType() == BufferedImage.TYPE_3BYTE_BGR) {
            return image;
        }
        BufferedImage rgb = new BufferedImage(image.getWidth(), image.getHeight(), BufferedImage.TYPE_INT_RGB);
        Graphics2D graphics = rgb.createGraphics();
        try {
            graphics.drawImage(image, 0, 0, null);
        } finally {
            graphics.dispose();
        }
        return rgb;
    }
}
