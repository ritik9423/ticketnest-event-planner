package com.ticketnest.api.dto.common;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SectionDto {
    private String id;
    private String type;
    private String title;
    private String body;
    private boolean enabled;
    private String alignment;
    private String cta;
    private String background;
    private String color;
}
