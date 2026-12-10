package com.ticketnest.api.converter;

import com.fasterxml.jackson.core.type.TypeReference;
import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;
import java.util.LinkedHashMap;
import java.util.Map;

@Converter
public class StringMapConverter implements AttributeConverter<Map<String, String>, String> {

    @Override
    public String convertToDatabaseColumn(Map<String, String> value) {
        return JsonConverterSupport.writeJson(value == null ? Map.of() : value, "Failed to serialize JSON map");
    }

    @Override
    public Map<String, String> convertToEntityAttribute(String dbData) {
        if (dbData == null || dbData.isBlank()) {
            return new LinkedHashMap<>();
        }
        return JsonConverterSupport.readJson(dbData, new TypeReference<>() {}, "Failed to deserialize JSON map");
    }
}
