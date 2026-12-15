import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const projectRoot = fileURLToPath(new URL('../', import.meta.url));
const sourceRoot = resolve(process.env.PORTFOLIO_SOURCE_ROOT || resolve(projectRoot, '../..'));
const projects = {
  showmoa: 'career/sources/showmoa-backend',
  'test-moa': 'career/sources/test-moa',
  pawmento: 'pawmento/backend',
};
const modifiers = new Set(['public', 'protected', 'private', 'abstract', 'static', 'final', 'transient', 'volatile', 'sealed']);
const relations = ['ManyToOne', 'OneToMany', 'OneToOne'];
const groupEnd = { '(': ')', '[': ']', '{': '}' };
const fieldPattern = /^([\w$]+(?: \. [\w$]+)*(?: < .*? >)?(?: \[ \])*) ([\w$]+)(?: \[ \])*(?= [=,]|$)/;

function afterGroup(tokens, start) {
  const close = groupEnd[tokens[start]];
  let index = start + 1;
  while (index < tokens.length && tokens[index] !== close) {
    index = Object.hasOwn(groupEnd, tokens[index]) ? afterGroup(tokens, index) : index + 1;
  }
  if (index === tokens.length) throw new Error(`Java 선언에서 "${close}"을(를) 찾을 수 없다`);
  return index + 1;
}

function* declarations(tokens, start = 0, end = tokens.length) {
  let first = start;
  let initializer = false;
  for (let index = start; index < end; index++) {
    const token = tokens[index];
    if (token === '=') initializer = true;
    if (!Object.hasOwn(groupEnd, token) && token !== ';') continue;

    const next = token === ';' ? index + 1 : afterGroup(tokens, index);
    if (token === ';' || (token === '{' && !initializer)) {
      const header = tokens.slice(first, index);
      if (header.length) yield { header, body: token === '{' ? [index + 1, next - 1] : null };
      first = next;
      initializer = false;
    }
    index = next - 1;
  }
}

function readHeader(tokens) {
  const annotations = new Map();
  const flags = new Set();
  let index = 0;
  while (tokens[index] === '@' || modifiers.has(tokens[index])) {
    if (tokens[index] !== '@') {
      flags.add(tokens[index++]);
      continue;
    }

    let name = tokens[++index];
    while (tokens[++index] === '.') name = tokens[++index];
    const end = tokens[index] === '(' ? afterGroup(tokens, index) : index;
    annotations.set(name, end === index ? [] : tokens.slice(index + 1, end - 1));
    index = end;
  }
  return { annotations, flags, declaration: tokens.slice(index) };
}

function stringArgument(tokens, key) {
  const index = tokens?.findIndex((token, i) => token === key && tokens[i + 1] === '=') ?? -1;
  return index >= 0 ? tokens[index + 2]?.match(/^"([^"\\]*)"$/)?.[1] : undefined;
}

function readFields(tokens, bounds, embeddable) {
  const fields = [];
  for (const member of declarations(tokens, ...bounds)) {
    const { annotations, flags, declaration } = readHeader(member.header);
    if (member.body || flags.has('static') || flags.has('transient') || annotations.has('Transient')) continue;
    const match = fieldPattern.exec(declaration.join(' '));
    if (!match) continue;

    const [, type, name] = match;
    const kind = relations.find((annotation) => annotations.has(annotation));
    const typeNames = type.match(/[\w$]+/g);
    const embeddedId = annotations.has('EmbeddedId');
    const primary = annotations.has('Id') || embeddedId;
    const idReference = !kind && (!primary || embeddable) && /^(?:long|int|(?:[\w$]+ \. )*(?:Long|Integer|UUID|String))$/.test(type)
      ? name.match(/^(.+)Id$/)?.[1]
      : undefined;
    fields.push({
      type: type.replace(/\s+/g, ''),
      name,
      column: stringArgument(annotations.get('Column'), 'name') || name,
      primary,
      embeddedId,
      joinColumn: annotations.has('JoinColumn'),
      kind,
      target: kind ? typeNames.at(-1) : undefined,
      idReference,
      mappedBy: stringArgument(annotations.get(kind), 'mappedBy'),
    });
  }
  return fields;
}

function readPersistentClasses(file) {
  const source = readFileSync(file, 'utf8');
  const tokens = source.match(/\/\*[\s\S]*?\*\/|\/\/[^\r\n]*|"""[\s\S]*?"""|"(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*'|[\w$]+|[^\s]/g) ?? [];
  const code = tokens.filter((token) => !token.startsWith('//') && !token.startsWith('/*'));
  const classes = [];
  const imports = new Map();
  let packageName;
  for (const { header, body } of declarations(code)) {
    const { annotations, declaration } = readHeader(header);
    const [kind, name] = declaration;
    if (kind === 'package') packageName = declaration.slice(1).join('');
    if (kind === 'import' && name !== 'static' && declaration.at(-1) !== '*') {
      imports.set(declaration.at(-1), declaration.slice(1).join(''));
    }
    const embeddable = annotations.has('Embeddable');
    if (body && kind === 'class' && (annotations.has('Entity') || embeddable)) {
      classes.push({ name, packageName, imports, entity: annotations.has('Entity'), fields: readFields(code, body, embeddable) });
    }
  }
  return classes;
}

function qualifiedName(packageName, name) {
  return packageName ? `${packageName}.${name}` : name;
}

function expandEmbeddedIds(entity, embeddables) {
  return entity.fields.flatMap((field) => {
    if (!field.embeddedId) return field;
    const name = field.type.includes('.') ? field.type
      : entity.imports.get(field.type) ?? qualifiedName(entity.packageName, field.type);
    const key = embeddables.get(name);
    if (!key?.fields.length) return field;
    return key.fields.map((part) => ({ ...part, column: part.name, primary: true, embeddedKeyPart: true }));
  });
}

function entityId(name) {
  return name.replace(/([A-Z])([A-Z][a-z])/g, '$1_$2')
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2').replace(/[^\w]/g, '_').toUpperCase();
}

function renderErd(entities, { keysOnly, inferIdRefs, stripSuffix, idAliases }) {
  const lines = ['erDiagram', '    direction LR'];
  const edges = [];
  const unmatched = [];
  const suffix = stripSuffix?.toLowerCase();
  function displayName(name) {
    return suffix && name.length > suffix.length && name.toLowerCase().endsWith(suffix)
      ? name.slice(0, -suffix.length)
      : name;
  }
  const displayId = (name) => entityId(displayName(name));
  const byDisplayName = new Map();
  if (inferIdRefs || stripSuffix || idAliases.size) {
    for (const entity of entities.values()) {
      const key = displayName(entity.name).toLowerCase();
      if (byDisplayName.has(key)) throw new Error(`ERD 엔티티 표시 이름이 중복된다 (${displayName(entity.name)})`);
      byDisplayName.set(key, entity);
    }
  }
  const relationshipTarget = (name) => stripSuffix && name
    ? byDisplayName.get(displayName(name).toLowerCase())
    : entities.get(name);

  for (const { name, fields } of entities.values()) {
    lines.push(`    ${displayId(name)} {`);
    for (const field of fields) {
      const target = relationshipTarget(field.target);
      const prefix = field.idReference?.toLowerCase();
      const alias = idAliases.get(prefix);
      const reference = alias ? displayName(alias).toLowerCase() : (inferIdRefs ? prefix : undefined);
      const candidate = reference ? byDisplayName.get(reference) : undefined;
      const inferred = candidate?.name === name ? undefined : candidate;
      if (reference && !candidate) unmatched.push(`${name}.${field.name}`);
      const toOne = field.kind === 'ManyToOne' || field.kind === 'OneToOne';
      if (!keysOnly || field.primary || field.joinColumn || toOne || inferred) {
        const foreign = inferred || ((toOne || field.joinColumn) && field.kind !== 'OneToMany' && !field.mappedBy);
        const keys = [field.primary && 'PK', foreign && 'FK'].filter(Boolean).join(', ');
        const column = field.column.replace(/[^\w-]/g, '_');
        const type = field.type.replace(/[\w$]+/g, displayName).replace(/[^\w\[\]-]/g, '_');
        lines.push(`        ${type} ${column}${keys ? ` ${keys}` : ''}`);
      }
      if (inferred) {
        const cardinality = field.embeddedKeyPart ? '}o--||' : '}o..||';
        edges.push(`    ${displayId(name)} ${cardinality} ${displayId(inferred.name)} : "${field.name}"`);
      }
      if (!target) continue;

      const inverseKind = field.kind === 'OneToMany' ? 'ManyToOne' : 'OneToOne';
      if (field.mappedBy && target.fields.some((related) =>
        related.name === field.mappedBy && relationshipTarget(related.target)?.name === name && related.kind === inverseKind)) continue;

      const [from, to] = field.kind === 'ManyToOne' ? [target.name, name] : [name, target.name];
      const cardinality = field.kind === 'OneToOne' ? '||--||' : '||--o{';
      edges.push(`    ${displayId(from)} ${cardinality} ${displayId(to)} : "${field.name}"`);
    }
    lines.push('    }');
  }
  return { text: [...lines, ...edges, ''].join('\n'), relations: edges.length, unmatched };
}

function extract(sourceDir, destination, { include, ...options }) {
  const source = resolve(sourceDir);
  const javaFiles = readdirSync(source, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith('.java'))
    .map((entry) => resolve(entry.parentPath, entry.name)).sort();

  const available = new Map();
  const embeddables = new Map();
  for (const file of javaFiles) {
    for (const persistentClass of readPersistentClasses(file)) {
      const { name, packageName, entity } = persistentClass;
      if (entity) {
        if (available.has(name)) throw new Error(`${source}: 엔티티 이름이 중복된다 (${name})`);
        available.set(name, persistentClass);
      } else {
        embeddables.set(qualifiedName(packageName, name), persistentClass);
      }
    }
  }
  if (!available.size) throw new Error(`${source}: @Entity 클래스가 0개다`);

  const selected = include ?? [...available.keys()];
  const entities = new Map();
  for (const name of [...selected].sort()) {
    const entity = available.get(name);
    if (!entity) throw new Error(`${source}: --include 엔티티를 찾을 수 없다 (${name})`);
    const fields = expandEmbeddedIds(entity, embeddables);
    if (include && !fields.some((field) => field.primary)) {
      console.warn(`${name}에 PK가 없다 (@MappedSuperclass 상속 키는 읽지 않음)`);
    }
    entities.set(name, { name, fields });
  }

  const diagram = renderErd(entities, options);
  const output = resolve(destination);
  mkdirSync(dirname(output), { recursive: true });
  writeFileSync(output, diagram.text);
  console.log(`${source} → ${output}: 엔티티 ${entities.size}개, 관계 ${diagram.relations}개`);
  if (options.inferIdRefs || options.idAliases.size) {
    console.log(`선택한 엔티티에 매칭되지 않은 ID 필드 ${diagram.unmatched.length}개`);
    for (const field of diagram.unmatched) console.log(`  ${field}`);
  }
}

function parseIdAliases(value) {
  const aliases = new Map();
  if (value === undefined) return aliases;
  for (const pair of value.split(',')) {
    const match = /^\s*([\w$]+)\s*=\s*([\w$]+)\s*$/.exec(pair);
    if (!match) throw new Error(`--id-alias에 필드접두=엔티티 형식이 필요하다 (${pair})`);
    const prefix = match[1].toLowerCase();
    if (aliases.has(prefix)) throw new Error(`--id-alias 필드 접두사가 중복된다 (${match[1]})`);
    aliases.set(prefix, match[2]);
  }
  return aliases;
}

function main(args) {
  const { values, positionals } = parseArgs({
    args,
    allowPositionals: true,
    options: {
      all: { type: 'boolean' },
      include: { type: 'string' },
      'keys-only': { type: 'boolean' },
      'infer-id-refs': { type: 'boolean' },
      'strip-suffix': { type: 'string' },
      'id-alias': { type: 'string' },
    },
  });
  const options = {
    keysOnly: values['keys-only'],
    inferIdRefs: values['infer-id-refs'],
    stripSuffix: values['strip-suffix'],
    idAliases: parseIdAliases(values['id-alias']),
  };
  if (values.all && positionals.length === 0 && values.include === undefined) {
    for (const [slug, source] of Object.entries(projects)) {
      extract(resolve(sourceRoot, source), resolve(projectRoot, 'diagrams', `${slug}-erd.mmd`), options);
    }
    return;
  }

  const [source, output] = positionals;
  const include = values.include?.split(',').map((name) => name.trim());
  if (values.all || positionals.length !== 2 || (include && !include.every(Boolean))) {
    throw new Error('사용법: node scripts/extract-erd.mjs <소스폴더> <출력.mmd> [--include 엔티티1,엔티티2] [--keys-only] [--infer-id-refs] [--strip-suffix 접미사] [--id-alias 필드접두=엔티티,...]');
  }
  extract(source, output, { include, ...options });
}

try {
  main(process.argv.slice(2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
