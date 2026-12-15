---
order: 1
title: 쇼모아
repo: https://github.com/dawn-guys/showmoa-backend
cover:
  image: /portfolio/images/showmoa/showmoa.webp
  imageAlt: 쇼모아 로고와 공연 포스터가 표시된 모바일 홈 화면
  summary: 공연 정보 통합 검색·찜 캘린더 서비스
  period: 2026-08 - 2026-11
  team: 4인
  role: CTO · 백엔드
  features:
    - 공연 정보 매일 수집·동기화
    - 검색·지도
    - 찜 캘린더
  metric: 동시 사용자 10명 p95 약 200ms, 오류 0% (2vCPU·4GB, k6)
  metricsExtra:
    - 공연 약 5,000건·극장 약 1,000곳 전수 확인(주 1회)
    - 일 재조회 5~6분
  stack: [Java, Spring Boot, PostgreSQL, Docker, Grafana]
architecture:
  decisions:
    - title: 기술 A를 고른 이유
      points: [선택 근거는 6단계에서 작성, 비교한 대안은 6단계에서 작성]
    - title: 기술 B를 고른 이유
      points: [선택 근거는 6단계에서 작성, 비교한 대안은 6단계에서 작성]
    - title: 기술 C를 고른 이유
      points: [선택 근거는 6단계에서 작성, 비교한 대안은 6단계에서 작성]
  diagram: /portfolio/diagrams/showmoa-architecture.svg
  erd: /portfolio/diagrams/showmoa-erd.svg
features:
  - title: 공연 정보 동기화 파이프라인
    points:
      - 공공 API 조회 제한을 공연 ID 해시 7분할로 나눔
      - 호출 실패 시 대기 후 재시도, 소진되면 중단 처리
    flowchart: /portfolio/images/placeholder.svg
    snippet:
      lang: java
      code: '// 코드 스니펫은 6단계에서 저장소 코드로 채움'
      permalink: https://github.com/dawn-guys/showmoa-backend
  - title: 배포 안전장치와 자동 롤백
    points:
      - 배포 중 스키마 변경은 중단 후 수동 적용하도록 규칙화
      - DB 백업·복원 검증, 상태 확인 실패 시 이전 이미지로 자동 롤백
    flowchart: /portfolio/images/placeholder.svg
    snippet:
      lang: yaml
      code: '# 코드 스니펫은 6단계에서 저장소 코드로 채움'
      permalink: https://github.com/dawn-guys/showmoa-backend
  - title: 모니터링과 알림
    points:
      - Grafana 대시보드·알림 구축
      - 5xx 비율로 장애 징후를 조기 탐지
    flowchart: /portfolio/images/placeholder.svg
    snippet:
      lang: yaml
      code: '# 코드 스니펫은 6단계에서 저장소 코드로 채움'
      permalink: https://github.com/dawn-guys/showmoa-backend
troubleshooting:
  - title: 5xx 비율 증가의 원인을 찾아 복구
    problem: Grafana 5xx 알림
    cause: 설정 위치 오류
    solution: 6단계에서 작성
    result: 복구
    learned: 6단계에서 작성
    before: /portfolio/images/placeholder.svg
    after: /portfolio/images/placeholder.svg
  - title: 공공 API 조회 제한 안에서 전체 데이터 동기화
    problem: 공공 API 조회 제한
    cause: 6단계에서 작성
    solution: 공연 ID 해시 7분할 + 재시도·중단 처리
    result: 일 재조회 5~6분
    learned: 6단계에서 작성
    before: /portfolio/images/placeholder.svg
    after: /portfolio/images/placeholder.svg
---
