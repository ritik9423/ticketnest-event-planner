package com.ticketnest.api.dto.response;

import com.ticketnest.api.dto.common.SectionDto;
import java.util.List;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LandingPageResponse {
    private String eventId;
    private String theme;
    private String template;
    private String font;
    private int radius;
    private int spacing;
    private String background;
    private String text;
    private List<SectionDto> sections;
}
