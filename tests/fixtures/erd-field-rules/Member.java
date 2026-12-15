import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.ManyToOne;

@Entity
class Member {
    @Id
    private Long memberId;

    private Long managerId;

    @ManyToOne
    private Member mentor;
}
