package fr.mrqsdf.modrelisbackend.entity;

import fr.mrqsdf.modrelisbackend.storage.file.json.CardFieldJson;
import jakarta.persistence.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.annotations.UpdateTimestamp;
import org.hibernate.annotations.UuidGenerator;
import org.hibernate.type.SqlTypes;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Entity(name = "card")
@Table(name = "card")
public class Card {

    @Id
    @UuidGenerator
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(name = "uuid", nullable = false, length = 36)
    private UUID uuid;

    @Column(name = "title", nullable = false)
    private String title;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "project_uuid", nullable = false)
    private Project project;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "card_type_uuid", nullable = false)
    private CardType cardType;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false, columnDefinition = "DATETIME(3)")
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false, columnDefinition = "DATETIME(3)")
    private LocalDateTime updatedAt;

    @Transient
    private String description;

    @Transient
    private List<CardFieldJson> fieldValues = List.of();


    public Card() {
    }

    public Card(String title, CardType type) {
        this.title = title;
        setCardType(type);
    }

    public UUID getUuid() {
        return uuid;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title){
        this.title = title;
    }

    public CardType getCardType() {
        return cardType;
    }

    public void setCardType(CardType newCardType) {
        if (this.cardType == newCardType) {
            return;
        }

        CardType previousCardType = this.cardType;
        this.cardType = newCardType;

        if (previousCardType != null) {
            previousCardType.detachCard(this);
        }

        if (newCardType != null) {
            newCardType.attachCard(this);
        }
    }

    public Project getProject() {
        return project;
    }

    public void setProject(Project project) {
        this.project = project;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }
    public void updateTimer() {
        updatedAt = LocalDateTime.now();
    }

    public void setFileContent(String description, List<CardFieldJson> fieldValues) {
        this.description = description;
        this.fieldValues = fieldValues == null ? List.of() : List.copyOf(fieldValues);
    }

    public String getDescription() {
        return description;
    }

    public List<CardFieldJson> getFieldValues() {
        return fieldValues;
    }
}
