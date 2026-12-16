---
order: 3
title: PawMento
site: https://pawmento.newlecture.com
repos:
  - label: GitHub
    url: https://github.com/likelion-backendschool-9th/pawmento
cover:
  image: /portfolio/images/pawmento/cover.webp
  imageAlt: PawMento 앱의 다이어리 캘린더, 커뮤니티, 엽서 화면
  summary: 반려동물 추억 기록 플랫폼
  period: 2026-11 – 2026-12
  team: 5인
  role: 백엔드
  features:
    - 반려동물 기록
    - 커뮤니티
    - AI 엽서 생성
  contribution:
    - 커뮤니티(글·댓글·좋아요·북마크)
    - 신고와 글 숨김
    - AI 엽서
  metric: 테스트 시간의 47%였던 Spring 컨텍스트 기동을 공통 설정으로 통합
  metricsExtra:
    - 컨텍스트 시작 80회 → 40회
    - 이슈 400여 건 상태 자동 반영
  stack: [Java, Spring Boot, PostgreSQL, Docker, GitHub Actions, JUnit5]
demos:
  - image: /portfolio/images/pawmento/diary-calendar.webp
    still: /portfolio/images/pawmento/diary-calendar-still.webp
    caption: 일기와 달력
    alt: 일기 목록에서 일기를 열고 달력에서 날짜를 골라 그날 기록을 보는 모바일 화면
  - image: /portfolio/images/pawmento/memory-garden.webp
    still: /portfolio/images/pawmento/memory-garden-still.webp
    caption: 기억의 정원
    alt: 기억의 정원 안내를 지나 나비를 눌러 남겨 둔 기억 한 조각을 여는 모바일 화면
  - image: /portfolio/images/pawmento/postcard.webp
    still: /portfolio/images/pawmento/postcard-still.webp
    caption: 기억 엽서
    alt: 우체통에서 엽서 보관함을 열고 엽서의 그림 앞면과 편지 뒷면을 보는 모바일 화면
  - image: /portfolio/images/pawmento/community.webp
    still: /portfolio/images/pawmento/community-still.webp
    caption: 커뮤니티 글
    alt: 커뮤니티 글 목록에서 사진이 있는 글을 열어 보는 모바일 화면
architecture:
  decisions:
    - title: API 버전 접두사는 addPathPrefix로 일괄 적용
      points:
        - context-path는 MockMvc 테스트에 적용되지 않아 테스트 경로와 실제 경로가 달라짐
        - Spring 7의 API 버전 기능은 v1·v2를 함께 운영할 때 가치가 있어 보류
    - title: 예외 처리는 공통 부모 예외만 전역에서 처리
      points:
        - 도메인 예외를 하나씩 import하면 global과 도메인 사이에 순환 의존이 생김
        - '"작성자만 수정할 수 있다" 같은 업무 규칙을 서비스가 아닌 도메인에 둘 수 있게 팀 규칙으로 문서화'
    - title: 빌드는 GitHub Actions, 서버는 GHCR 이미지만 받음
      points:
        - 다른 팀과 함께 쓰는 서버의 CPU·메모리를 빌드에 쓰지 않음
        - develop 병합 시 검사 → 이미지 빌드 → 배포 → 응답 확인까지 자동 진행
  diagram: /portfolio/diagrams/pawmento-architecture.svg
  erd: /portfolio/diagrams/pawmento-erd.svg
features:
  - title: 커뮤니티 API와 동시 수정 처리
    points:
      - 글·댓글 작성·조회·수정·삭제와 좋아요·북마크·신고 API 개발
      - 동시 수정/삭제 경합은 @Version 충돌을 409로, 지운 글·댓글 접근은 404로 처리하고 테스트로 검증
    snippet:
      lang: java
      code: |-
        private PostJpaEntity savePostChange(PostJpaEntity change) {
          try {
            PostJpaEntity saved = postJpaRepository.save(change);
            // flush해야 @Version 충돌이 커밋 때가 아니라 여기서 난다
            postJpaRepository.flush();
            return saved;
          }
          catch (OptimisticLockingFailureException e) {
            // 읽은 뒤 다른 요청이 먼저 고치거나 지우거나 숨겼다. 지운 글이 오래된 수정으로 되살아나지 않게 거절한다
            throw new PostConcurrentModificationException(e);
          }
        }
      permalink: https://github.com/likelion-backendschool-9th/pawmento/blob/8019114650a73cf3c78e385b31de93bdc90d00e3/backend/src/main/java/com/pawmento/community/adapter/out/persistence/PostPersistenceAdapter.java#L107-L118
  - title: AI 엽서와 정책 요구 반영
    points:
      - AI 엽서 그림 생성기를 Cloudflare Workers AI에서 Gemini로 교체
      - 엽서 요청마다 제3자 제공·국외 이전 동의를 따로 받고 만 18세 이상인지 확인
    snippet:
      lang: java
      code: |-
        // 요청마다 제3자 제공과 국외 이전에 따로 동의받고 만 18세 이상인지 확인한다.
        record RequestPostcardRequest(
            @NotNull(message = "엽서로 만들 기록을 골라 주세요.") @Valid Source source,
            @Size(max = 200, message = "설명은 200자까지 쓸 수 있어요.") String note,
            @NotNull(message = "개인정보 제3자 제공에 동의해 주세요.")
                @AssertTrue(message = "개인정보 제3자 제공에 동의해 주세요.")
                @JsonDeserialize(using = JsonBooleanOnly.class)
                Boolean thirdPartyConsent,
            @NotNull(message = "개인정보 국외 이전에 동의해 주세요.")
                @AssertTrue(message = "개인정보 국외 이전에 동의해 주세요.")
                @JsonDeserialize(using = JsonBooleanOnly.class)
                Boolean overseasTransferConsent,
            @NotNull(message = "만 18세 이상인지 확인해 주세요.")
                @AssertTrue(message = "만 18세 이상인지 확인해 주세요.")
                @JsonDeserialize(using = JsonBooleanOnly.class)
                Boolean adultConfirmed,
            @NotNull(message = "엽서 동의 버전을 보내 주세요.")
                @JsonDeserialize(using = StrictJson.class)
                Integer consentVersion) {
      permalink: https://github.com/likelion-backendschool-9th/pawmento/blob/8019114650a73cf3c78e385b31de93bdc90d00e3/backend/src/main/java/com/pawmento/postcard/adapter/in/web/RequestPostcardRequest.java#L8-L26
  - title: CI/CD와 이슈 자동화
    points:
      - PR 검사 병합 필수 조건, 병합 시 개발 서버 자동 반영
      - GitHub 이슈·PR 상태를 Notion 할 일 DB에 자동 반영해 이슈 400여 건 운영
      - 같은 이슈의 동기화를 차례로 돌리도록 바꿔 Notion 할 일 DB에 중복 행이 생기지 않게 함(#380)
    flowchart: /portfolio/diagrams/pawmento-flow.svg
    snippet:
      lang: yaml
      code: |-
        sync:
          needs: group
          # 전체 맞춤과 이벤트가 서로의 값을 덮어쓰지 않도록 모든 쓰기를 저장소 공통 묶음에서 차례로 돌린다 (#405).
          # 전체 맞춤 중에는 다른 이벤트가 기다린다. 기본값(queue: single)은 다음 실행이 오면 대기 중인 한 건을 취소한다.
          # 완료로 닫힌 이슈의 이벤트가 취소되지 않도록 queue: max로 대기 중인 실행을 100개까지 남긴다.
          concurrency:
            group: notion-todo-write
            cancel-in-progress: false
            queue: max
      permalink: https://github.com/likelion-backendschool-9th/pawmento/blob/8019114650a73cf3c78e385b31de93bdc90d00e3/.github/workflows/notion-todo.yml#L46-L54
troubleshooting:
  - title: Spring 컨텍스트 기동이 테스트 시간의 47%
    problem: 백엔드 테스트에서 Spring 컨텍스트가 80번 새로 떠 테스트 클래스 시간 합계의 47%(26.6분 중 12.4분)를 차지
    cause: '@SpringBootTest 109개가 Mockito 빈·Clock·properties 조합으로 갈리고, JVM당 캐시 16개를 넘으면 다시 뜸'
    solution: 공통 테스트 어노테이션 @PawmentoSpringTest로 설정을 모으고 도메인별 PR 8개로 옮긴 뒤 분리 검사 추가
    result: 컨텍스트 시작 80회 → 40회, 원격 전체 테스트 평균 9분 8초 → 7분 54초(약 13% 단축)
    learned: '@MockitoBean·@Import·properties 중 하나만 달라도 테스트 컨텍스트 캐시 키가 달라져 새 컨텍스트가 뜸'
    before: /portfolio/diagrams/pawmento-before.svg
    after: /portfolio/diagrams/pawmento-after.svg
  - title: 가짜 첨부 id가 다른 테스트의 사진 정리를 막은 문제
    problem: '바꾸지 않은 일기 첨부 동시성 테스트 하나가 PR #808의 CI에서 같은 줄로 두 번 연속 실패'
    cause: 글 테스트가 넣은 가짜 자산 id가 공유 DB에서 다른 테스트의 진짜 자산 id와 겹쳐, 사진이 참조 중으로 보여 정리를 건너뜀
    solution: 가짜 자산 id를 음수 -(postId * 10 + order)로 바꿔 양수인 진짜 id와 겹칠 수 없게 함
    result: 테스트 한 줄 수정 뒤 CI 백엔드 테스트 통과
    learned: DB를 비우지 않고 함께 쓰는 통합 테스트에서 외래 키 없는 가짜 id는 상관없는 테스트의 데이터와 겹칠 수 있음
  - title: 이전 버전으로 되돌리면 탈퇴 회원의 좋아요가 남는 문제
    problem: 좋아요 테이블을 모르는 이전 버전으로 되돌리면, 탈퇴 회원 하드 삭제 때 좋아요 행이 남거나 삭제가 롤백될 수 있음
    cause: 되돌려도 DB의 새 테이블은 남는데, 그 행의 삭제를 새 버전의 애플리케이션 코드에만 맡김
    solution: post_likes의 post_id·member_id 외래 키에 ON DELETE CASCADE를 걸고, 하드 삭제 코드의 명시적 삭제도 유지
    result: 이전 버전의 삭제를 SQL로 흉내 낸 테스트(#364-S8)를 더해 CI 통과 후 병합(#975)
    learned: JPQL 벌크 삭제에도 DB의 ON DELETE CASCADE가 적용되어, 코드 버전과 상관없이 자식 행이 함께 지워짐
---
