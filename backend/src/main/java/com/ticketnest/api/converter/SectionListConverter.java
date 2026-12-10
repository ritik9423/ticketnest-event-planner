package com.ticketnest.api.converter;

import com.fasterxml.jackson.core.type.TypeReference;
import com.ticketnest.api.dto.common.SectionDto;
import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;
import java.util.ArrayList;
import java.util.List;

@Converter
public class SectionListConverter implements AttributeConverter<List<SectionDto>, String> {

    @Override
    public String convertToDatabaseColumn(List<SectionDto> value) {
        return JsonConverterSupport.writeJson(value == null ? List.of() : value, "Failed to serialize sections JSON");
    }

    @Override
    public List<SectionDto> convertToEntityAttribute(String dbData) {
        if (dbData == null || dbData.isBlank()) {
            return new ArrayList<>();
        }
        return JsonConverterSupport.readJson(dbData, new TypeReference<>() {}, "Failed to deserialize sections JSON");
    }
}
