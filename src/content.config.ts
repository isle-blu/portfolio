import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const text = z.string().trim().min(1).max(120);
const path = z.string().trim().min(1);
const items = z.array(text).min(1);
const serviceUrl = z.string().trim().url().startsWith('https://').refine((value) => {
  const hostname = URL.parse(value)?.hostname.replace(/\.$/, '');
  return hostname !== 'localhost' && hostname !== '127.0.0.1';
}, '서비스 주소에 localhost 또는 127.0.0.1을 쓸 수 없다');

const projects = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/projects', retainBody: true }),
  schema: z.object({
    order: z.number().int().positive(),
    title: text,
    site: serviceUrl.optional(),
    repos: z.array(z.object({
      label: text,
      url: text.regex(/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/?$/),
    }).strict()).min(1),
    cover: z.object({
      image: path,
      imageAlt: text,
      summary: text,
      period: text,
      team: text,
      role: text,
      features: items,
      contribution: items,
      metric: text,
      metricsExtra: z.array(text),
      stack: items,
    }).strict(),
    demoLayout: z.enum(['mobile', 'web']).default('mobile'),
    demos: z.array(z.object({
      image: path.startsWith('/portfolio/images/'),
      still: path.startsWith('/portfolio/images/'),
      caption: text,
      alt: text,
    }).strict()).optional(),
    architecture: z.object({
      decisions: z.array(z.object({
        title: text,
        points: items,
      }).strict()).min(1),
      diagram: path,
      erd: path,
    }).strict(),
    features: z.array(z.object({
      title: text,
      points: items,
      flowchart: path.optional(),
      snippet: z.object({
        lang: text,
        code: z.string().refine((value) => value.trim().length > 0, '코드 스니펫이 비어 있다'),
        permalink: z.string().trim().url().regex(/^https:\/\/github\.com\//),
      }).strict(),
    }).strict()).min(1),
    troubleshooting: z.array(z.object({
      title: text,
      problem: text,
      cause: text,
      solution: text,
      result: text,
      learned: text,
      before: path.optional(),
      after: path.optional(),
    }).strict().superRefine(({ before, after }, context) => {
      if ((before === undefined) === (after === undefined)) return;
      context.addIssue({
        code: 'custom',
        path: [before === undefined ? 'before' : 'after'],
        message: '전후 그림은 두 경로를 함께 지정해야 한다',
      });
    })).min(2).max(3),
  }).strict(),
});

export const collections = { projects };
