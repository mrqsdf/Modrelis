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

@Entity(name = "card_type")
@Table(name = "card_type",
        uniqueConstraints = {
                @UniqueConstraint(
                        name = "uk_card_type_title_project",
                        columnNames = {"title", "project_uuid"}
                )
        })
public class CardType {

    @Id
    @UuidGenerator
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(name = "uuid", nullable = false, length = 36)
    private UUID uuid;

    @Column(name = "title", nullable = false)
    private String title;

    @JoinColumn(name = "project_uuid", nullable = false)
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    private Project project;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false, columnDefinition = "DATETIME(3)")
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false, columnDefinition = "DATETIME(3)"
    )
    private LocalDateTime updatedAt;

    @OneToMany(mappedBy = "cardType",
            cascade = CascadeType.ALL)
    private List<Card> cards = new ArrayList<>();

    @OneToMany(mappedBy = "cardType",
            cascade = CascadeType.ALL,
            orphanRemoval = true)
    private List<CardField> cardFields = new ArrayList<>();

    @Transient
    private String description;


    public CardType() {
    }

    public CardType(String title) {
        this.title = title;
    }

    public UUID getUuid() {
        return uuid;
    }

    public String getTitle() {
        return title;
    }

    public Project getProject() {
        return project;
    }

    public void setProject(Project project) {
        this.project = project;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public void addCard(Card card) {
        card.setCardType(this);
    }

    public void removeCard(Card card) {
        if (card.getCardType() == this) {
            card.setCardType(null);
        }
    }

    protected void attachCard(Card card) {
        if (!cards.contains(card)) {
            cards.add(card);
        }
    }

    protected void detachCard(Card card) {
        cards.remove(card);
    }

    public void addCardField(CardField cardField){
        cardField.setCardType(this);
    }

    public void removeCardField(CardField cardField){
        if (cardField.getCardType() == this){
            cardField.setCardType(null);
        }
    }

    protected void attachCardField(CardField cardField){
        if (!cardFields.contains(cardField)){
            cardFields.add(cardField);
        }
    }

    protected void detachCardField(CardField cardField){
        cardFields.remove(cardField);
    }

    public List<Card> getCards() {
        return cards;
    }

    public List<CardField> getCardFields() {
        return cardFields;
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
