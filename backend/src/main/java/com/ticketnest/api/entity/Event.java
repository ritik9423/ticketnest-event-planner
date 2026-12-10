package com.ticketnest.api.entity;

import com.ticketnest.api.converter.FieldListConverter;
import com.ticketnest.api.converter.SectionListConverter;
import com.ticketnest.api.dto.common.FieldDto;
import com.ticketnest.api.dto.common.SectionDto;
import com.ticketnest.api.entity.enums.EventStatus;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Convert;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

@Entity
@Table(name = "events")
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Event {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(length = 36)
    private String id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "organization_id", nullable = false)
    private Organization organization;

    @Column(nullable = false, length = 200)
    private String name;

    @Column(nullable = false, columnDefinition = "TEXT")
    @Builder.Default
    private String description = "";

    @Column(nullable = false, length = 80)
    private String category;

    @Column(name = "event_date", nullable = false)
    private LocalDate eventDate;

    @Column(name = "start_time", nullable = false, length = 20)
    @Builder.Default
    private String startTime = "09:00";

    @Column(name = "end_time", nullable = false, length = 20)
    @Builder.Default
    private String endTime = "17:00";

    @Column(nullable = false, length = 200)
    @Builder.Default
    private String venue = "";

    @Column(nullable = false, length = 120)
    @Builder.Default
    private String city = "";

    @Column(nullable = false, length = 255)
    @Builder.Default
    private String address = "";

    @Column(nullable = false)
    @Builder.Default
    private boolean online = false;

    @Column(nullable = false, length = 512)
    @Builder.Default
    private String meeting = "";

    @Column(nullable = false, length = 160)
    @Builder.Default
    private String organizer = "";

    @Column(nullable = false, length = 190)
    @Builder.Default
    private String email = "";

    @Column(nullable = false, length = 40)
    @Builder.Default
    private String phone = "";

    @Column(nullable = false, length = 512)
    @Builder.Default
    private String banner = "";

    @Column(nullable = false, length = 512)
    @Builder.Default
    private String logo = "";

    @Column(nullable = false, length = 40)
    @Builder.Default
    private String status = EventStatus.DRAFT.getLabel();

    @Column(nullable = false, unique = true, length = 220)
    private String slug;

    @Column(nullable = false, length = 32)
    @Builder.Default
    private String theme = "#15803d";

    @Column(nullable = false, length = 80)
    @Builder.Default
    private String template = "Modern Conference";

    @Column(nullable = false, length = 60)
    @Builder.Default
    private String font = "Inter";

    @Column(nullable = false)
    @Builder.Default
    private int radius = 9;

    @Column(nullable = false)
    @Builder.Default
    private int spacing = 65;

    @Column(nullable = false, length = 32)
    @Builder.Default
    private String background = "";

    @Column(name = "text_color", nullable = false, length = 32)
    @Builder.Default
    private String textColor = "";

    @Convert(converter = SectionListConverter.class)
    @Column(name = "sections_json", nullable = false, columnDefinition = "JSON")
    @Builder.Default
    private List<SectionDto> sectionsJson = new ArrayList<>();

    @Convert(converter = FieldListConverter.class)
    @Column(name = "fields_json", nullable = false, columnDefinition = "JSON")
    @Builder.Default
    private List<FieldDto> fieldsJson = new ArrayList<>();

    @OneToMany(mappedBy = "event", cascade = CascadeType.ALL, orphanRemoval = true)
    @Builder.Default
    private List<TicketCategory> tickets = new ArrayList<>();

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;
}
