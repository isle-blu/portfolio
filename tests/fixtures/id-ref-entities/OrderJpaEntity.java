import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.ManyToOne;
import java.util.UUID;

@Entity
public class OrderJpaEntity {
    @Id
    private Long id;

    private Long memberId;
    private Long authorId;
    private Integer MeMbErId;
    private Double MEMBERId;
    private UUID customerId;

    @ManyToOne
    private MemberJpaEntity reviewer;
}
