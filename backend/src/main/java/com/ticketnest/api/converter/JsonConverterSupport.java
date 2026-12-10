package com.ticketnest.api.converter;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

final class JsonConverterSupport {

    private static final ObjectMapper MAPPER = new ObjectMapper();

    private JsonConverterSupport() {}

    static String writeJson(Object value, String errorMessage) {
        try {
            return MAPPER.writeValueAsString(value);
        } catch (Exception ex) {
            throw new IllegalStateException(errorMessage, ex);
        }
    }

    static <T> T readJson(String dbData, TypeReference<T> typeRef, String errorMessage) {
        try {
            JsonNode node = MAPPER.readTree(dbData);
            // H2 JSON columns can double-encode string values passed via AttributeConverter<T, String>
            if (node != null && node.isTextual()) {
                return MAPPER.readValue(node.asText(), typeRef);
            }
            return MAPPER.convertValue(node, typeRef);
        } catch (Exception ex) {
            throw new IllegalStateException(errorMessage, ex);
        }
    }
}
