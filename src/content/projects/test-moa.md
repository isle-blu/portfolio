---
order: 2
title: Test Moa
repo: https://github.com/likelion-backendschool-9th/test-moa
cover:
  image: /portfolio/images/test-moa/home-mockup.webp
  imageAlt: 테스트 둘러보기 버튼과 보상이 표시된 테스트 카드 목록이 있는 Test Moa 홈 화면
  summary: 개발자·테스터 연결 피드백 플랫폼
  period: 2026-10 - 2026-11
  team: 5인
  role: 백엔드
  features:
    - 테스트 의뢰·보상·피드백 운영
    - SSE 실시간 채팅(새 메시지/읽음)
  metric: PR 140여 건을 같은 규칙으로 병합, 병합만으로 테스트 서버 반영
  metricsExtra:
    - 자동 배포 파이프라인 착수 4일 내 구축
    - 채팅 테스트 100여 개
  stack: [Java, Spring Boot, PostgreSQL, Docker, GitHub Actions, Nginx, JUnit5]
architecture:
  decisions:
    - title: 기술 A를 고른 이유
      points: [선택 근거는 6단계에서 작성, 비교한 대안은 6단계에서 작성]
    - title: 기술 B를 고른 이유
      points: [선택 근거는 6단계에서 작성, 비교한 대안은 6단계에서 작성]
    - title: 기술 C를 고른 이유
      points: [선택 근거는 6단계에서 작성, 비교한 대안은 6단계에서 작성]
  diagram: /portfolio/diagrams/test-moa-architecture.svg
  erd: /portfolio/diagrams/test-moa-erd.svg
features:
  - title: SSE 실시간 채팅
    points:
      - 새 메시지·읽음 상태를 SSE로 전달
      - 재연결 시 순번 기반으로 유실 메시지 보충
    flowchart: /portfolio/images/placeholder.svg
    snippet:
      lang: java
      code: '// 코드 스니펫은 6단계에서 저장소 코드로 채움'
      permalink: https://github.com/likelion-backendschool-9th/test-moa
  - title: 자동 배포 파이프라인
    points:
      - develop 병합 시 검사 → 이미지 빌드(GHCR) → 테스트 서버 반영
      - 착수 4일 내 구축
    flowchart: /portfolio/images/placeholder.svg
    snippet:
      lang: yaml
      code: '# 코드 스니펫은 6단계에서 저장소 코드로 채움'
      permalink: https://github.com/likelion-backendschool-9th/test-moa
  - title: 협업 규칙 자동화
    points:
      - Git Flow·커밋/PR 규칙 문서화
      - PR 라벨·담당자 자동 지정
    flowchart: /portfolio/images/placeholder.svg
    snippet:
      lang: yaml
      code: '# 코드 스니펫은 6단계에서 저장소 코드로 채움'
      permalink: https://github.com/likelion-backendschool-9th/test-moa
troubleshooting:
  - title: SSE 재연결 시 메시지 유실
    problem: SSE 재연결 시 메시지 유실
    cause: 6단계에서 작성
    solution: 순번 기반 보충
    result: 두 참여자가 동시에 10개씩 보내도 순번 1~20 누락 없음
    learned: 6단계에서 작성
    before: /portfolio/images/placeholder.svg
    after: /portfolio/images/placeholder.svg
  - title: 트러블슈팅 항목은 6단계에서 작성
    problem: 6단계에서 작성
    cause: 6단계에서 작성
    solution: 6단계에서 작성
    result: 6단계에서 작성
    learned: 6단계에서 작성
    before: /portfolio/images/placeholder.svg
    after: /portfolio/images/placeholder.svg
---
