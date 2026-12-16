# 다이어그램

- Mermaid 원본의 파일 이름은 `<slug>-{architecture,erd}.mmd`, 필요한 프로젝트에만 `<slug>-{flow,before,after}.mmd` 규칙을 따른다.
- 이미지와 다이어그램 의존성을 설치한 뒤, 로컬에서 `npm run images && npm run erd && npm run diagrams` 순으로 실행한다. SVG 출력 위치는 `public/diagrams/`다.
- 원본 저장소의 상위 폴더는 `PORTFOLIO_SOURCE_ROOT`로 바꿀 수 있다. 개별 ERD는 `node scripts/extract-erd.mjs <소스폴더> <출력.mmd> [--include 엔티티1,엔티티2]`로 추출한다.
- 생성 후 `npm run build && npm test`로 확인한다.
