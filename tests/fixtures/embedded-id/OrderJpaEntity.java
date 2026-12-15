package fixture;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;

@Entity
class OrderJpaEntity {
    @Id
    private Long id;
}
