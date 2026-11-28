package fr.mrqsdf.modrelisbackend.entity;

import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.annotations.UuidGenerator;
import org.hibernate.type.SqlTypes;

import java.util.UUID;

@Entity(name = "card_field")
@Table(name = "card_field",
        uniqueConstraints = {
                @UniqueConstraint(
                        name = "uk_card_field_name_card_type",
                        columnNames = {"field", "card_type_uuid"}
                )
        })
public class CardField {

    @Id
    @UuidGenerator
    @Column(name = "uuid", nullable = false, length = 36)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    private UUID uuid;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "card_type_uuid", nullable = false)
    private CardType cardType;

    @Column(name = "field", nullable = false, length = 150)
    private String field;

    @Column(name = "obligatory", nullable = false)
    private boolean obligatory;

    //string max de 50 character
    @Column(name = "type", nullable = false, length = 50)
    @Enumerated(EnumType.STRING)
    private FieldType type;


    public CardField() {
    }

    public CardField(CardType cardType, String field, FieldType type, boolean obligatory) {
        this.field = field;
        this.type = type;
        this.obligatory = obligatory;
        setCardType(cardType);
    }

    public UUID getUuid() {
        return uuid;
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
            previousCardType.detachCardField(this);
        }

        if (newCardType != null) {
            newCardType.attachCardField(this);
        }
    }

    public String getField() {
        return field;
    }

    public void setField(String field) {
        this.field = field;
    }

    public FieldType getType() {
        return type;
    }

    public void setType(FieldType type) {
        this.type = type;
    }

    public boolean isObligatory() {
        return obligatory;
    }

    public void setObligatory(boolean obligatory) {
        this.obligatory = obligatory;
    }
}
