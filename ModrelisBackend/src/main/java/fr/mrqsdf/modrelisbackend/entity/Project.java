package fr.mrqsdf.modrelisbackend.entity;


import jakarta.persistence.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.annotations.UpdateTimestamp;
import org.hibernate.annotations.UuidGenerator;
import org.hibernate.type.SqlTypes;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity(name = "project")
@Table(name = "project")
public class Project {

    @Id
    @UuidGenerator
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(name = "uuid", nullable = false, length = 36)
    private UUID uuid;

    @Column(name = "name", nullable = false)
    private String name;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false, columnDefinition = "DATETIME(3)")
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false, columnDefinition = "DATETIME(3)"
    )
    private LocalDateTime updatedAt;

    @OneToMany(mappedBy = "project",
            cascade = CascadeType.ALL,
            orphanRemoval = true)
    private List<CardType> cardTypes = new ArrayList<>();

    @OneToMany(mappedBy = "project",
            cascade = CascadeType.ALL,
            orphanRemoval = true)
    private List<Card> cards = new ArrayList<>();

    @OneToMany(mappedBy = "project",
            cascade = CascadeType.ALL,
            orphanRemoval = true)
    private List<Page> pages = new ArrayList<>();

    @Transient
    private String description;

    public Project(String name) {
        this.name = name;
    }


    public Project() {

    }

    public UUID getUuid() {
        return uuid;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public List<CardType> getCardTypes() {
        return cardTypes;
    }

    public void addCardType(CardType cardType) {
        cardTypes.add(cardType);
        cardType.setProject(this);
    }

    public void removeCardType(CardType cardType) {
        cardTypes.remove(cardType);
        cardType.setProject(null);
    }

    public void addCard(Card card) {
        if (card.getCardType() == null ||
                card.getCardType().getProject() != this) {
            throw new IllegalArgumentException(
                    "Le type de carte doit appartenir au même projet"
            );
        }
        cards.add(card);
        card.setProject(this);
    }

    public void removeCard(Card card) {
        card.getCardType().removeCard(card);
        cards.remove(card);
        card.setProject(null);
    }

    public List<Card> getCards() {
        return cards;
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


    public void setFileContent(String description) {
        this.description = description;
    }

    public String getDescription() {
        return description;
    }
}
