package fixture;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;

@Embeddable
class OrderItemId {
    @Column(name = "parent_id")
    private Long parentId;
    private Long productId;
}
