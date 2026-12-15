type OtherProject = {
  period: string;
  title: string;
  stack: string;
  description: string;
  github?: string;
};

export const otherProjects: OtherProject[] = [
  {
    period: '2022-04 - 2022-12',
    title: '케어요정',
    stack: 'Java, Spring Boot, JPA, MariaDB',
    description: '요양시설 검색 플랫폼. N+1을 일괄 조회로 바꿔 검색 응답 27.2초 → 0.30초',
  },
];
