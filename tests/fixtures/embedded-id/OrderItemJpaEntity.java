package fixture;

import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;

@Entity
class OrderItemJpaEntity {
    @EmbeddedId
    private OrderItemId id;
}
