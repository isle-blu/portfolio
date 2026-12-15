import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.MappedSuperclass;

@MappedSuperclass
abstract class BaseRow {
    @Id
    private Long id;
}

@Entity
class InheritedKey extends BaseRow {
    private String label;
}
