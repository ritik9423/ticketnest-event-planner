package com.ticketnest.api.dto.request;

import com.ticketnest.api.dto.common.FieldDto;
import com.ticketnest.api.dto.common.SectionDto;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import lombok.Data;

@Data
public class EventRequest {
    @NotBlank(message = "Event name is required.")
    private String name;

    private String description = "";

    @NotBlank(message = "Category is required.")
    private String category;

    @NotNull(message = "Event date is required.")
    private LocalDate date;

    private String time = "09:00";
    private String endTime = "17:00";
    private String venue = "";
    private String city = "";
    private String address = "";
    private boolean online;
    private String meeting = "";
    private String organizer = "";
    private String email = "";
    private String phone = "";
    private String banner = "";
    private String logo = "";
    private String status = "Draft";
    private String slug;
    private String theme = "#15803d";
    private String template = "Modern Conference";
    private String font = "Inter";
    private Integer radius = 9;
    private Integer spacing = 65;
    private String background = "";
    private String text = "";
    private List<SectionDto> sections = new ArrayList<>();
    private List<FieldDto> fields = new ArrayList<>();
}
