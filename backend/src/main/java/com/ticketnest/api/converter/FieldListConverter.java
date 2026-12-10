package com.ticketnest.api.converter;

import com.fasterxml.jackson.core.type.TypeReference;
import com.ticketnest.api.dto.common.FieldDto;
import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;
import java.util.ArrayList;
import java.util.List;

@Converter
public class FieldListConverter implements AttributeConverter<List<FieldDto>, String> {

    @Override
    public String convertToDatabaseColumn(List<FieldDto> value) {
        return JsonConverterSupport.writeJson(value == null ? List.of() : value, "Failed to serialize fields JSON");
    }

    @Override
    public List<FieldDto> convertToEntityAttribute(String dbData) {
        if (dbData == null || dbData.isBlank()) {
            return new ArrayList<>();
        }
        return JsonConverterSupport.readJson(dbData, new TypeReference<>() {}, "Failed to deserialize fields JSON");
    }
}
