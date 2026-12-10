package com.ticketnest.api.dto.request;

import com.ticketnest.api.dto.common.SectionDto;
import java.util.List;
import lombok.Data;

@Data
public class LandingPageUpdateRequest {
    private String theme;
    private String template;
    private String font;
    private Integer radius;
    private Integer spacing;
    private String background;
    private String text;
    private List<SectionDto> sections;
}
