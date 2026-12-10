package com.ticketnest.api.dto.response;

import com.ticketnest.api.dto.common.FieldDto;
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
public class EventResponse {
    private String id;
    private String organizationId;
    private String name;
    private String description;
    private String category;
    private String date;
    private String time;
    private String endTime;
    private String venue;
    private String city;
    private String address;
    private boolean online;
    private String meeting;
    private String organizer;
    private String email;
    private String phone;
    private String banner;
    private String logo;
    private String status;
    private int registrations;
    private String slug;
    private String theme;
    private String template;
    private String font;
    private int radius;
    private int spacing;
    private String background;
    private String text;
    private List<SectionDto> sections;
    private List<FieldDto> fields;
    private List<TicketResponse> tickets;
}
