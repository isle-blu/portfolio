---
order: 1
title: 쇼모아
site: https://showmoa.vercel.app
repos:
  - label: 백엔드
    url: https://github.com/dawn-guys/showmoa-backend
  - label: 프론트엔드
    url: https://github.com/dawn-guys/showmoa-frontend
cover:
  image: /portfolio/images/showmoa/cover.webp
  imageAlt: 쇼모아 앱의 홈, 공연 검색, 공연 상세 화면
  summary: 공연 정보 통합 검색·찜 캘린더 서비스
  period: 2026-08 – 2026-11
  team: 4인
  role: CTO · 백엔드
  features:
    - 공연 정보 매일 수집·동기화
    - 검색·지도
    - 찜 캘린더
  contribution:
    - API 설계
    - KOPIS 데이터 수집·동기화
    - 실행 환경·설정
    - 서버 배포·운영
    - 모니터링·성능 측정
  metric: 동시 사용자 10명 p95 약 200ms, 오류 0% (2vCPU·4GB, k6)
  metricsExtra:
    - 공연 약 5,000건·극장 약 1,000곳 동기화
    - 일 재조회 5~6분
  stack: [Java, Spring Boot, PostgreSQL, Docker, Grafana]
demos:
  - image: /portfolio/images/showmoa/demo-home.webp
    still: /portfolio/images/showmoa/demo-home-still.webp
    caption: 홈 인기 순위와 장르
    alt: 홈에서 인기 공연 순위를 보고 장르 탭을 뮤지컬, 콘서트로 바꿔 보는 모바일 화면
  - image: /portfolio/images/showmoa/demo-detail.webp
    still: /portfolio/images/showmoa/demo-detail-still.webp
    caption: 공연 상세
    alt: 공연 상세에서 포스터와 공연 기간·시간, 출연진, 공연장 주소를 보는 모바일 화면
  - image: /portfolio/images/showmoa/demo-search.webp
    still: /portfolio/images/showmoa/demo-search-still.webp
    caption: 공연 검색
    alt: 검색창에 뮤지컬을 입력해 결과 목록을 보고 공연 상세로 들어가는 모바일 화면
  - image: /portfolio/images/showmoa/demo-map.webp
    still: /portfolio/images/showmoa/demo-map-still.webp
    caption: 공연장 지도
    alt: 대학로 지도에서 공연장 핀을 보고 아래 목록에서 공연을 확인하는 모바일 화면
architecture:
  decisions:
    - title: 전체 재검증 대신 요일별 1/7 재검증
      points:
        - 기존 공연 전부를 매일 다시 조회하면 실행 시간 한도(110분)에 걸려 매번 같은 뒷부분이 빠짐
        - 공연 ID 해시로 7조각에 고정 배정해, 진행 상태 저장이나 스키마 변경 없이 매일 그날 조각만 확인
    - title: 분산 락과 이미지 레지스트리는 도입하지 않음
      points:
        - 앱 인스턴스가 하나라 동기화 작업에 락이 필요 없고, 서버에서 바로 빌드하는 구성이 가장 단순
        - '"빌드가 서버 메모리에 부담이 되면 CI + GHCR로 옮긴다"는 전환 조건을 문서에 기록'
    - title: 배포 중 스키마 변경은 자동으로 적용하지 않음
      points:
        - 이미지를 되돌려도 DB는 되돌아가지 않으므로, 새 스키마 스크립트가 있으면 배포를 멈추고 백업 후 수동 적용
        - 그 외 배포는 상태 확인(/actuator/health) 결과로 판정하고, 실패하면 이전 이미지로 자동 롤백
  diagram: /portfolio/diagrams/showmoa-architecture.svg
  erd: /portfolio/diagrams/showmoa-erd.svg
features:
  - title: 공연 정보 동기화 파이프라인
    points:
      - 매일 새벽 변경분 갱신 → 전체 목록 확인 → 오늘 요일 조각 재검증 순서로 KOPIS와 맞춤
      - 동기화의 모든 KOPIS 호출이 공용 KopisApiThrottle을 거쳐 호출 간격과 차단 시 재시도를 한 곳에서 관리
      - 차단 재시도가 실행 시간 한도를 넘기게 되면 기다리지 않고 중단 상태로 기록
    flowchart: /portfolio/diagrams/showmoa-flow.svg
    snippet:
      lang: java
      code: |-
        private <T> T callWithRetry(Supplier<T> apiCall, KopisSyncDeadline deadline) {
            int attempt = 0;
            while (true) {
                deadline.checkBeforeCall();
                try {
                    return apiCall.get();
                } catch (RestClientException e) {
                    attempt++;
                    if (attempt > MAX_RETRIES) {
                        throw e;
                    }
                    long backoffMillis = RETRY_BACKOFF_BASE_MILLIS * (1L << (attempt - 1));
                    deadline.checkBeforeWait(backoffMillis, e);
                    log.warn("경고: KOPIS 호출 실패(시도 {}/{}), {}초 후 재시도 - {}",
                            attempt, MAX_RETRIES, backoffMillis / 1000, e.getMessage());
                    sleep(backoffMillis);
                }
            }
        }
      permalink: https://github.com/dawn-guys/showmoa-backend/blob/fb2817f6af2686e359001cdb474eb868c14564d1/src/main/java/com/dawnguys/findtheatre/external/kopis/KopisApiThrottle.java#L44-L62
  - title: 배포 안전장치와 자동 롤백
    points:
      - 배포 전 실행 중인 이미지를 previous 태그로 보관하고, 새 버전이 상태 확인을 통과하지 못하면 되돌림
      - 매일 DB 백업 후 덤프 목차를 검사해 성공·실패 신호를 남기고, 복원 시험 스크립트를 따로 둠
    snippet:
      lang: bash
      code: |-
        if [[ -z "$running_image" ]]; then
          record FAIL "새 버전 확인 실패. 되돌릴 이전 이미지가 없음"
          exit 1
        fi

        docker tag "$IMAGE:previous" "$IMAGE:latest"
        rollback_repo
        if compose up -d --no-build --force-recreate app && previous_app_ready; then
          record ROLLBACK "새 버전 확인 실패. 이전 이미지와 $prev_sha로 되돌림"
          exit 1
        fi
        record ROLLBACK_FAILED "새 버전 확인 실패 후 이전 이미지로도 확인 실패. 가이드의 '복구가 실패했을 때'를 보세요"
      permalink: https://github.com/dawn-guys/showmoa-backend/blob/fb2817f6af2686e359001cdb474eb868c14564d1/deploy/deploy.sh#L91-L102
  - title: 모니터링과 알림
    points:
      - Grafana Alloy로 앱(/actuator/prometheus)과 서버 지표를 모아 Grafana Cloud 대시보드로 확인
      - 서버 밖 감시(UptimeRobot)로 401·5xx·무응답을 메일로 알림
      - 대시보드의 5xx 비율과 경로별 p95로 특정 API의 장애 징후를 확인
    snippet:
      lang: hcl
      code: |-
        prometheus.scrape "app" {
          targets         = [{"__address__" = "app:8080", "job" = "findtheatre-app"}]
          metrics_path    = "/actuator/prometheus"
          scrape_interval = "60s"
          forward_to      = [prometheus.relabel.keep.receiver]
        }
      permalink: https://github.com/dawn-guys/showmoa-backend/blob/fb2817f6af2686e359001cdb474eb868c14564d1/deploy/alloy/config.alloy#L26-L31
troubleshooting:
  - title: 공식 한도보다 적게 호출했는데도 KOPIS가 차단
    problem: 초당 10회 한도보다 훨씬 적게 호출했는데도 150~300회마다 일시 차단됨
    cause: 문서의 초당 한도와 별개로, 누적 호출량을 기준으로 한 차단이 있는 것으로 추정
    solution: 호출 간 150ms·10회마다 5초 대기, 차단 시 1·2·4·8·16분 간격으로 최대 5회 재시도
    result: 서버 동기화에서 생긴 차단이 모두 1분 뒤 첫 재시도에서 풀려 적재가 끝까지 진행됨
    learned: 대기를 1분부터 두 배씩 늘리면 짧은 차단은 첫 재시도에서 풀리고, 긴 장애는 약 31분 안에 중단으로 판정됨
  - title: 실행 시간 한도 안에서 전체 공연 재검증
    problem: 기존 공연 약 3,500건을 매일 전부 상세 조회하면 실행 시간 한도(110분)에 걸림
    cause: 한도에서 멈출 때마다 목록의 같은 뒷부분이 남아, 그 공연들은 변경 사항이 계속 반영되지 않음
    solution: 공연 ID 해시를 7로 나눈 나머지를 요일에 고정 배정해, 매일 그날 조각(약 1/7)만 재검증
    result: 일 재조회 5~6분, 변경분 갱신에서 놓친 수정도 일주일 안에 한 번은 다시 확인
    learned: String.hashCode는 Java 명세로 값이 정해져 있어, 상태 저장 없이도 같은 공연이 같은 조각에 배정됨
    before: /portfolio/diagrams/showmoa-before.svg
    after: /portfolio/diagrams/showmoa-after.svg
  - title: 막 띄운 앱에서 p95가 604ms로 측정
    problem: 공휴일 조회 경로의 p95가 604ms로 대시보드에 표시됨
    cause: 요청이 한두 건이면 p95가 가장 느린 한 건이 되고, 그 한 건을 캐시가 빈 첫 요청으로 추정(반복 요청 약 40ms)
    solution: 성능은 요청이 충분한 구간에서 판단하도록 대시보드 안내에 추가하고, k6로 기준선을 측정
    result: 동시 사용자 10명 p95 약 200ms, 오류 0%, CPU 16%(2vCPU·4GB)
    learned: 앱이 계산하는 경로별 p95는 최근 1~2분 요청만 쓰므로, 표본이 적으면 사실상 최댓값이 됨
---
