import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('../scripts/extract-erd.mjs', import.meta.url));
const entities = fileURLToPath(new URL('./fixtures/entities/', import.meta.url));
const idRefEntities = fileURLToPath(new URL('./fixtures/id-ref-entities/', import.meta.url));
const embeddedIdEntities = fileURLToPath(new URL('./fixtures/embedded-id/', import.meta.url));
const fieldRuleEntities = fileURLToPath(new URL('./fixtures/erd-field-rules/', import.meta.url));

function temporaryFolder(t) {
  const path = mkdtempSync(join(tmpdir(), 'portfolio-erd-'));
  t.after(() => rmSync(path, { recursive: true, force: true }));
  return path;
}

function extract(...args) {
  const result = spawnSync(process.execPath, [script, ...args], { encoding: 'utf8' });
  if (result.error) throw result.error;
  return result;
}

test('S17: 엔티티 3개와 관계를 Mermaid로 추출한다', (t) => {
  const output = join(temporaryFolder(t), 'entities.mmd');
  const result = extract(entities, output);
  assert.equal(result.status, 0, result.stderr);
  const diagram = readFileSync(output, 'utf8');
  assert.match(diagram, /^erDiagram\n/);
  assert.deepEqual(Array.from(diagram.matchAll(/^    (\w+) \{$/gm), ([, name]) => name), ['COMMENT', 'MEMBER', 'POST']);
  assert.equal(Array.from(diagram.matchAll(/^    POST \|\|--o\{ COMMENT : "post"$/gm)).length, 1);
  assert.match(diagram, /Long id PK/);
  assert.match(diagram, /String display_name/);
  assert.doesNotMatch(diagram, /POST_VIEW/);
});

test('S17b: 엔티티가 없는 폴더는 경로를 알리고 기존 ERD를 보존한다', (t) => {
  const emptyFolder = temporaryFolder(t);
  const output = join(emptyFolder, 'existing.mmd');
  const original = 'erDiagram\n    EXISTING\n';
  writeFileSync(output, original);

  const result = extract(emptyFolder, output);
  assert.equal(result.status, 1);
  assert.ok(result.stderr.includes(emptyFolder), result.stderr);
  assert.match(result.stderr, /@Entity 클래스가 0개/);
  assert.equal(readFileSync(output, 'utf8'), original);
});

test('--include는 선택한 엔티티와 선택 범위 내 관계만 남긴다', (t) => {
  const folder = temporaryFolder(t);
  const output = join(folder, 'filtered.mmd');
  const linked = extract(entities, output, '--include', 'Post,Comment');
  assert.equal(linked.status, 0, linked.stderr);
  const linkedDiagram = readFileSync(output, 'utf8');
  assert.match(linkedDiagram, /POST \|\|--o\{ COMMENT/);
  assert.doesNotMatch(linkedDiagram, /MEMBER/);

  const isolated = extract(entities, output, '--include', 'Post,Member');
  assert.equal(isolated.status, 0, isolated.stderr);
  const isolatedDiagram = readFileSync(output, 'utf8');
  assert.match(isolatedDiagram, /MEMBER \{/);
  assert.match(isolatedDiagram, /POST \{/);
  assert.doesNotMatch(isolatedDiagram, /COMMENT|--/);
});

test('--keys-only는 Comment의 기본 키와 관계를 남기고 일반 컬럼을 제외한다', (t) => {
  const folder = temporaryFolder(t);
  const source = join(folder, 'entities');
  cpSync(entities, source, { recursive: true });
  const comment = join(source, 'Comment.java');
  const original = readFileSync(comment, 'utf8');
  writeFileSync(comment, original.replace(/\n\}\s*$/, `

    @jakarta.persistence.Column
    private String body;

    @jakarta.persistence.JoinColumn
    private Long referenceId;
}
`));

  const output = join(folder, 'keys.mmd');
  const result = extract(source, output, '--keys-only', '--include', 'Post,Comment');
  assert.equal(result.status, 0, result.stderr);
  const diagram = readFileSync(output, 'utf8');
  assert.match(diagram, /^erDiagram\n    direction LR\n/);
  assert.match(diagram, /COMMENT \{\s+Long id PK\s+Post post FK\s+Long referenceId FK\s+\}/);
  assert.match(diagram, /POST \|\|--o\{ COMMENT : "post"/);
  assert.doesNotMatch(diagram, /\bbody\b|\bcomments\b/);
});

test('--infer-id-refs는 접미사를 뺀 선택 엔티티와 ID 필드를 점선으로 연결한다', (t) => {
  const output = join(temporaryFolder(t), 'id-refs.mmd');
  const options = ['--infer-id-refs', '--strip-suffix', 'JpaEntity', '--keys-only'];
  const result = extract(idRefEntities, output, ...options);
  assert.equal(result.status, 0, result.stderr);
  const diagram = readFileSync(output, 'utf8');
  assert.match(diagram, /^    MEMBER \{$/m);
  assert.match(diagram, /^    ORDER \{$/m);
  assert.match(diagram, /^        Long memberId FK$/m);
  assert.match(diagram, /^        Integer MeMbErId FK$/m);
  assert.match(diagram, /^    ORDER \}o\.\.\|\| MEMBER : "memberId"$/m);
  assert.doesNotMatch(diagram, /JPA_ENTITY|customerId|MEMBERId|authorId/);
  assert.match(result.stdout, /OrderJpaEntity\.customerId/);

  const filtered = extract(idRefEntities, output, ...options, '--include', 'OrderJpaEntity');
  assert.equal(filtered.status, 0, filtered.stderr);
  assert.doesNotMatch(readFileSync(output, 'utf8'), /memberId|MeMbErId|\}o\.\./);
  assert.match(filtered.stdout, /OrderJpaEntity\.memberId/);
});

test('--id-alias는 별칭 필드를 선택한 엔티티의 FK로 표시한다', (t) => {
  const output = join(temporaryFolder(t), 'alias.mmd');
  const result = extract(idRefEntities, output, '--strip-suffix', 'JpaEntity', '--keys-only', '--id-alias', 'author=Member');
  assert.equal(result.status, 0, result.stderr);
  const diagram = readFileSync(output, 'utf8');
  assert.match(diagram, /^        Long authorId FK$/m);
  assert.match(diagram, /^    ORDER \}o\.\.\|\| MEMBER : "authorId"$/m);
});

test('@EmbeddedId는 구성 필드를 PK로 펼치고 추론한 FK를 실선으로 잇는다', (t) => {
  const output = join(temporaryFolder(t), 'embedded-id.mmd');
  const options = ['--strip-suffix', 'JpaEntity', '--keys-only'];
  const plain = extract(embeddedIdEntities, output, ...options);
  assert.equal(plain.status, 0, plain.stderr);
  assert.match(readFileSync(output, 'utf8'), /ORDER_ITEM \{\s+Long parentId PK\s+Long productId PK\s+\}/);

  const inferred = extract(embeddedIdEntities, output, ...options, '--infer-id-refs', '--id-alias', 'parent=Order');
  assert.equal(inferred.status, 0, inferred.stderr);
  const diagram = readFileSync(output, 'utf8');
  assert.match(diagram, /ORDER_ITEM \{\s+Long parentId PK, FK\s+Long productId PK\s+\}/);
  assert.match(diagram, /^    ORDER_ITEM \}o--\|\| ORDER : "parentId"$/m);
  assert.doesNotMatch(diagram, /OrderItemId|ORDER_ITEM_ID|\}o\.\./);
  assert.match(inferred.stdout, /OrderItemJpaEntity\.productId/);
});

test('--strip-suffix는 JPA 관계 필드에 표시하는 타입에도 적용한다', (t) => {
  const output = join(temporaryFolder(t), 'field-type.mmd');
  const result = extract(idRefEntities, output, '--strip-suffix', 'JpaEntity', '--keys-only');
  assert.equal(result.status, 0, result.stderr);
  const diagram = readFileSync(output, 'utf8');
  assert.match(diagram, /^        Member reviewer FK$/m);
  assert.match(diagram, /^    MEMBER \|\|--o\{ ORDER : "reviewer"$/m);
  assert.doesNotMatch(diagram, /MemberJpaEntity/);
});

test('단일 @Id와 자기 자신을 가리키는 ID 필드는 관계 추론에서 제외한다', (t) => {
  const output = join(temporaryFolder(t), 'self-reference.mmd');
  const result = extract(fieldRuleEntities, output, '--infer-id-refs', '--id-alias', 'manager=Member', '--keys-only');
  assert.equal(result.status, 0, result.stderr);
  const diagram = readFileSync(output, 'utf8');
  for (const entity of ['MEMBER', 'ACCOUNT']) {
    assert.match(diagram, new RegExp(`${entity} \\{\\n        Long memberId PK\\n`, 'm'));
  }
  assert.doesNotMatch(diagram, /memberId"|managerId|MEMBER \}o\.\.\|\| MEMBER/);
  assert.doesNotMatch(result.stdout, /Member\.managerId/);
  assert.match(diagram, /^    MEMBER \|\|--o\{ MEMBER : "mentor"$/m);
});

test('@Transient와 transient 필드는 컬럼과 관계에서 제외한다', (t) => {
  const output = join(temporaryFolder(t), 'transient.mmd');
  const result = extract(fieldRuleEntities, output, '--infer-id-refs', '--id-alias', 'temporaryMember=Member,cachedMember=Member');
  assert.equal(result.status, 0, result.stderr);
  const diagram = readFileSync(output, 'utf8');
  assert.doesNotMatch(diagram, /temporaryMemberId|cachedMemberId|temporaryReviewer/);
  assert.match(diagram, /^        long ownerId$/m);
});

test('--include가 PK 없는 엔티티를 선택하면 stderr로만 경고한다', (t) => {
  const output = join(temporaryFolder(t), 'inherited-key.mmd');
  const selected = extract(fieldRuleEntities, output, '--include', 'InheritedKey,Member');
  assert.equal(selected.status, 0, selected.stderr);
  assert.equal(selected.stderr.trim(), 'InheritedKey에 PK가 없다 (@MappedSuperclass 상속 키는 읽지 않음)');
  assert.doesNotMatch(selected.stdout, /PK가 없다/);
  assert.match(readFileSync(output, 'utf8'), /^    INHERITED_KEY \{$/m);

  const all = extract(fieldRuleEntities, output);
  assert.equal(all.status, 0, all.stderr);
  assert.equal(all.stderr, '');
});

test('기본형 long과 int를 FK로 추론하고 매칭되지 않은 필드는 진단에 남긴다', (t) => {
  const output = join(temporaryFolder(t), 'primitive-ids.mmd');
  const result = extract(fieldRuleEntities, output, '--infer-id-refs', '--id-alias', 'owner=Member,editor=Member', '--keys-only');
  assert.equal(result.status, 0, result.stderr);
  const diagram = readFileSync(output, 'utf8');
  assert.match(diagram, /^        long ownerId FK$/m);
  assert.match(diagram, /^        int editorId FK$/m);
  assert.match(diagram, /^    ACCOUNT \}o\.\.\|\| MEMBER : "ownerId"$/m);
  assert.match(diagram, /^    ACCOUNT \}o\.\.\|\| MEMBER : "editorId"$/m);
  assert.doesNotMatch(diagram, /missingLongId|missingIntId/);
  assert.match(result.stdout, /매칭되지 않은 ID 필드 \d+개/);
  assert.match(result.stdout, /^  Account\.missingLongId$/m);
  assert.match(result.stdout, /^  Account\.missingIntId$/m);
});
