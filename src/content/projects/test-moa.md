---
order: 2
title: Test Moa
site: https://test-moa.newlecture.com
repos:
  - label: GitHub
    url: https://github.com/likelion-backendschool-9th/test-moa
cover:
  image: /portfolio/images/test-moa/cover.webp
  imageAlt: Test Moa 웹 홈 화면
  summary: 개발자·테스터 연결 피드백 플랫폼
  period: 2026-10 – 2026-11
  team: 5인
  role: 백엔드 · 프론트 공통
  features:
    - 테스트 의뢰·보상·피드백 운영
    - SSE 실시간 채팅(새 메시지/읽음)
  contribution:
    - 실시간 채팅
    - 프론트 공통·배포
  metric: PR 140여 건을 같은 규칙으로 병합, 병합만으로 테스트 서버 반영
  metricsExtra:
    - 자동 배포 파이프라인 착수 4일 내 구축
    - 채팅 테스트 100여 개
  stack: [Java, Spring Boot, PostgreSQL, Docker, GitHub Actions, Nginx, JUnit5]
demoLayout: web
demos:
  - image: /portfolio/images/test-moa/demo-browse.webp
    still: /portfolio/images/test-moa/demo-browse-still.webp
    caption: 모집 글 둘러보기
    alt: 홈의 테스트 모집 목록을 내려 보다가 북로그 모집 글을 열어 보상과 테스트 항목을 보는 웹 화면
  - image: /portfolio/images/test-moa/demo-feedback.webp
    still: /portfolio/images/test-moa/demo-feedback-still.webp
    caption: 피드백 쓰기
    alt: 참여 중인 테스트를 열고 테스트 항목에 피드백을 입력하는 웹 화면
  - image: /portfolio/images/test-moa/demo-chat.webp
    still: /portfolio/images/test-moa/demo-chat-still.webp
    caption: 실시간 채팅
    alt: 채팅함에서 북로그 대화방을 열고 개발자에게 메시지를 보내는 웹 화면
  - image: /portfolio/images/test-moa/demo-developer.webp
    still: /portfolio/images/test-moa/demo-developer-still.webp
    caption: 개발자 프로젝트 관리
    alt: 개발자 계정으로 내 프로젝트 현황과 모집 글 관리를 보는 웹 화면
architecture:
  decisions:
    - title: WebSocket 대신 SSE
      points:
        - 메시지는 일반 POST로 보내고, 서버는 새 메시지·읽음 알림만 보내면 되어 단방향 연결로 충분
        - 일반 HTTP라 nginx → Next(BFF) → Spring 경로를 그대로 사용
    - title: 채팅 순서는 PostgreSQL 방 행 잠금과 방별 순번으로 보장
      points:
        - 채팅용 저장소를 따로 두지 않고, 방 행을 잠근 뒤 lastSeq + 1로 순번을 매겨 순서·중복을 보장
        - Redis pub/sub은 서버가 한 대인 동안 필요 없어 보류(#267)
    - title: 알림에는 순번만 담고 내용은 조회 API로 받음
      points:
        - 메시지 본문의 권한 검사를 조회 API 한 곳에 모아, SSE는 로그인 회원의 참여 방 알림만 전달
        - 커밋 뒤에 알림을 보내(@TransactionalEventListener) 롤백된 메시지를 알리지 않음
  diagram: /portfolio/diagrams/test-moa-architecture.svg
  erd: /portfolio/diagrams/test-moa-erd.svg
features:
  - title: SSE 실시간 채팅
    points:
      - 새 메시지·읽음 상태를 SSE로 전달
      - 재연결 시 ready 이벤트를 계기로 after={seq} 조회해 순번 기반으로 유실 메시지 보충
      - 두 참여자가 동시에 10개씩 보내도 순번 1~20 누락 없음 (채팅 테스트 100여 개)
    flowchart: /portfolio/diagrams/test-moa-flow.svg
    snippet:
      lang: java
      code: |-
        @Override
        @Transactional
        public ChatMessageResponse sendMessage(String roomKey, Long userId, String text) {
            sanctionChecker.require(userId, Restriction.CHAT);
            // 참여자 조회가 방을 먼저 로딩하면 잠금 획득 뒤에도 예전 lastSeq를 볼 수 있다.
            // 방을 먼저 잠가 같은 방의 전송이 최신 순번을 읽게 한다.
            var room = roomRepository.findLockedByRoomKey(roomKey)
                    .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND));
            var me = requireParticipant(roomKey, userId);
            var recruitment = room.getRecruitment();
            if (readOnlyPolicy.isReadOnly(recruitment,
                    subscriptionChecker.isActive(recruitment.getProject().getUser().getId()), LocalDateTime.now())) {
                throw new BusinessException(ErrorCode.CHAT_READ_ONLY);
            }
            var message = room.createMessage(me, text);
            messageRepository.save(message);
            participantRepository.unhidePartner(room.getId(), me.getId());
            events.publishEvent(new ChatMessageSaved(roomKey, message.getSeq(),
                    participantRepository.findUserIdsByRoomId(room.getId())));
            return ChatMessageResponse.of(message, me.getId());
      permalink: https://github.com/likelion-backendschool-9th/test-moa/blob/7d0887afbae3aab3584f065e205c54618d500e3c/backend/src/main/java/com/testmoa/backend/service/impl/ChatServiceImpl.java#L152-L171
  - title: 자동 배포 파이프라인
    points:
      - develop 병합 시 검사 → 이미지 빌드(GHCR) → 테스트 서버 반영, 착수 4일 내 구축
      - 서버는 이미지를 받아 띄우기만 하고, 다른 팀과 함께 쓰는 서버에서 우리 저장소 이미지만 정리
    snippet:
      lang: yaml
      code: |-
        script: |
          set -e
          cd ~/test-moa
          # compose.prod.yaml, nginx 설정을 최신으로 맞춘다
          git pull --ff-only
          docker compose -f compose.prod.yaml pull
          docker compose -f compose.prod.yaml up -d --no-build
          # 같은 서버를 다른 팀도 쓰므로 우리 저장소에서 만든 이미지만 정리한다
          docker image prune -f --filter "label=org.opencontainers.image.source=$REPO_URL"
          docker compose -f compose.prod.yaml ps
          # .env의 TEAM_PORT가 응답할 때까지 최대 30초 기다린다
          TEAM_PORT=$(grep -E '^TEAM_PORT=' .env | cut -d= -f2)
          for i in $(seq 1 10); do
            # compose.prod.yaml이 127.0.0.1에만 포트를 열므로 localhost(::1일 수 있음) 대신 IP로 확인한다
            curl -fsS -o /dev/null "http://127.0.0.1:$TEAM_PORT" && exit 0
            sleep 3
          done
      permalink: https://github.com/likelion-backendschool-9th/test-moa/blob/7d0887afbae3aab3584f065e205c54618d500e3c/.github/workflows/deploy.yml#L236-L252
  - title: 협업 규칙 자동화
    points:
      - Git Flow·커밋/PR 규칙 문서화
      - PR을 열면 작성자를 담당자로 지정하고, 제목 유형(Feat·Fix 등)에 맞는 라벨을 자동으로 붙임
    snippet:
      lang: yaml
      code: |-
        case "$TITLE" in
          Feat:*|Design:*)                        label=enhancement ;;
          Fix:*|'!HOTFIX:'*)                      label=bug ;;
          Docs:*)                                 label=documentation ;;
          Test:*)                                 label=test ;;
          Refactor:*)                             label=refactor ;;
          Chore:*|Style:*|Comment:*|Rename:*|Remove:*) label=chore ;;
          '!BREAKING CHANGE:'*)                   label="breaking change" ;;
          *)                                      label="" ;;
        esac

        # 붙이기만 하고 지우지 않는다. 사람이 직접 붙인 라벨은 그대로 둔다
        if [ -n "$label" ]; then
          gh pr edit "$PR" --repo "$REPO" --add-label "$label"
        fi
      permalink: https://github.com/likelion-backendschool-9th/test-moa/blob/7d0887afbae3aab3584f065e205c54618d500e3c/.github/workflows/pr-meta.yml#L36-L50
troubleshooting:
  - title: SSE 재연결 시 메시지 유실
    problem: 백엔드 재배포 뒤 채팅 알림이 다시 오지 않고, 그 사이 보낸 메시지가 화면에 빠짐
    cause: 브라우저 EventSource는 200이 아닌 응답(재배포 중 503)을 받으면 자동 재연결을 멈춤
    solution: 연결이 CLOSED면 1초부터 최대 30초 간격으로 다시 열고, ready 때 after={seq}로 빠진 메시지 보충
    result: 백엔드를 멈췄다 다시 켜도 15초 안에 재연결되고, 빠진 메시지가 채워지며 열린 연결은 하나로 유지
    learned: EventSource는 200이 아닌 HTTP 응답을 받으면 자동 재연결하지 않고 CLOSED 상태로 끝남
  - title: 테스트 서버에서만 실시간 메시지가 오지 않음
    problem: 로컬과 달리 테스트 서버에서는 상대가 보낸 채팅 메시지가 새로고침해야만 보임
    cause: 서버 nginx에 SSE 경로 설정이 없어, 기본 버퍼링과 웹소켓용 Connection "upgrade" 헤더가 그대로 적용됨
    solution: SSE 경로 전용 location을 두고 버퍼링·캐시·gzip을 끄고 Connection ""과 read timeout 1h를 설정
    result: 테스트 서버에서 새로고침 없이 상대 메시지가 바로 보이는 것을 직접 확인
    learned: nginx location 안에 proxy_set_header를 하나라도 쓰면 바깥 블록의 헤더를 물려받지 않아 다시 적어야 함
  - title: 두 PR이 합쳐진 뒤 CI에서 생긴 DB 연결 부족
    problem: 각자 CI를 통과한 두 PR(#178·#181)이 합쳐진 뒤 테스트가 컨텍스트 시작 단계에서 멈춰 테스트 서버 배포도 중단
    cause: 설정이 다른 테스트 컨텍스트가 11개로 늘어 각자 연결 풀(최대 10개)을 유지해 PostgreSQL 한도 100을 넘은 것으로 추정
    solution: 캐시 수 제한은 create-drop이 공유 테이블을 지워 되돌리고, CI에서만 연결 풀을 5개로 제한(최대 55개)
    result: 'PR #185의 CI가 통과해 같은 날 병합했고, develop 병합 시 테스트 서버 자동 배포가 다시 진행됨'
    learned: 테스트가 쓰는 DB 연결 수는 풀 크기에 동시에 유지되는 컨텍스트 수를 곱해서 봐야 함
    before: /portfolio/diagrams/test-moa-before.svg
    after: /portfolio/diagrams/test-moa-after.svg
---
