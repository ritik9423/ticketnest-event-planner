package com.ticketnest.api.dto.common;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class FieldDto {
    private String id;
    private String type;
    private String label;
    private String placeholder;
    private boolean required;
    private String options;
    private String help;
    private int min;
    private int max;
    private String defaultValue;
}
