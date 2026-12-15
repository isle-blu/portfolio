import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Transient;

@Entity
class Account {
    @Id
    private Long memberId;

    @Transient
    private Long temporaryMemberId;

    private transient Long cachedMemberId;

    @jakarta.persistence.Transient
    @ManyToOne
    private Member temporaryReviewer;

    private long ownerId;
    private int editorId;
    private long missingLongId;
    private int missingIntId;
}
