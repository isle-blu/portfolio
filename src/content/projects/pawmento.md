---
order: 3
title: PawMento
repo: https://github.com/likelion-backendschool-9th/pawmento
cover:
  image: /portfolio/images/pawmento/pawmento.webp
  imageAlt: PawMento 로고와 반려견 사진, 오늘의 질문 및 다이어리 메뉴가 있는 모바일 홈 화면
  summary: 반려동물 추억 기록 플랫폼
  period: 2026-11 - 2026-12
  team: 5인
  role: 백엔드
  features:
    - 반려동물 기록
    - 커뮤니티
    - AI 엽서 생성
  metric: 테스트 시간의 47%였던 Spring 컨텍스트 기동을 공통 설정으로 통합
  metricsExtra:
    - 이슈 400여 건 상태 자동 반영
  stack: [Java, Spring Boot, PostgreSQL, Docker, GitHub Actions, JUnit5]
architecture:
  decisions:
    - title: 기술 A를 고른 이유
      points: [선택 근거는 6단계에서 작성, 비교한 대안은 6단계에서 작성]
    - title: 기술 B를 고른 이유
      points: [선택 근거는 6단계에서 작성, 비교한 대안은 6단계에서 작성]
    - title: 기술 C를 고른 이유
      points: [선택 근거는 6단계에서 작성, 비교한 대안은 6단계에서 작성]
  diagram: /portfolio/diagrams/pawmento-architecture.svg
  erd: /portfolio/diagrams/pawmento-erd.svg
features:
  - title: 커뮤니티 API와 정책 요구 반영
    points:
      - 커뮤니티 API 개발
      - 만 18세 확인, 국외 이전 동의 분리 수집 반영
    flowchart: /portfolio/images/placeholder.svg
    snippet:
      lang: java
      code: '// 코드 스니펫은 6단계에서 저장소 코드로 채움'
      permalink: https://github.com/likelion-backendschool-9th/pawmento
  - title: AI 엽서 생성
    points:
      - AI 엽서 생성 모델을 Gemini로 교체
    flowchart: /portfolio/images/placeholder.svg
    snippet:
      lang: java
      code: '// 코드 스니펫은 6단계에서 저장소 코드로 채움'
      permalink: https://github.com/likelion-backendschool-9th/pawmento
  - title: CI/CD와 이슈 자동화
    points:
      - PR 검사 병합 필수 조건, 병합 시 개발 서버 자동 반영
      - GitHub 이슈·PR 상태를 Notion 할 일 DB에 자동 반영
    flowchart: /portfolio/images/placeholder.svg
    snippet:
      lang: yaml
      code: '# 코드 스니펫은 6단계에서 저장소 코드로 채움'
      permalink: https://github.com/likelion-backendschool-9th/pawmento
troubleshooting:
  - title: Spring 컨텍스트 기동이 테스트 시간의 47%
    problem: Spring 컨텍스트 기동이 테스트 시간의 47%
    cause: 6단계에서 작성
    solution: 테스트 기준(시나리오당 기본 2개)·Test budget 도입
    result: 공통 설정으로 통합
    learned: 6단계에서 작성
    before: /portfolio/images/placeholder.svg
    after: /portfolio/images/placeholder.svg
  - title: 동시 수정/삭제 경합
    problem: 동시 수정/삭제 경합
    cause: 6단계에서 작성
    solution: 409/404로 처리하고 테스트로 검증
    result: 6단계에서 작성
    learned: 6단계에서 작성
    before: /portfolio/images/placeholder.svg
    after: /portfolio/images/placeholder.svg
---
