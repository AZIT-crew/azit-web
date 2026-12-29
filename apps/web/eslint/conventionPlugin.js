import fs from 'node:fs';
import path from 'node:path';

/**
 * AZIT 코드 컨벤션 ESLint 플러그인
 *
 * 사람이든 AI든 새 코드를 만들 때 기존 네이밍/파일 구조에서 벗어나지 않도록
 * 파일명·export 이름·상태 변수 이름을 정적으로 검사해요.
 *
 *   filename-convention     파일/디렉토리 이름 규칙
 *   export-matches-filename 파일명과 대표 export 이름 일치
 *   style-file-pair         *.css.ts 와 컴포넌트 파일 1:1 짝
 *   use-state-naming        const [value, setValue] = useState() 네이밍
 *   no-enum                 enum 대신 `as const` 객체 사용
 */

const SLICE_LAYERS = ['pages', 'widgets', 'features', 'entities'];
const API_VERB_PREFIX = /^(get|post|put|patch|delete|update)[A-Z][A-Za-z0-9]*$/;
const API_RESERVED_FILES = new Set(['index', 'types', 'keys', 'queries']);
const BOOLEAN_PREFIX = /^(is|has|should|can|will|did|show)[A-Z]/;

const PASCAL_CASE = /^[A-Z][A-Za-z0-9]*$/;
const CAMEL_CASE = /^[a-z][A-Za-z0-9]*$/;
const KEBAB_CASE = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/;
const HOOK_NAME = /^use[A-Z][A-Za-z0-9]*$/;

/**
 * 파일 경로를 src 기준으로 쪼개요.
 * src 밖의 파일이면 null 을 반환해서 규칙을 건너뛰어요.
 */
function parseFilename(context) {
  const filename = context.filename.replace(/\\/g, '/');
  const srcIndex = filename.lastIndexOf('/src/');
  if (srcIndex === -1) return null;

  const relative = filename.slice(srcIndex + '/src/'.length);
  const segments = relative.split('/');
  const basename = segments.at(-1);
  const dirs = segments.slice(0, -1);

  // Foo.test.tsx → { stem: 'Foo', ext: '.tsx', isTest: true }
  // Foo.css.ts   → { stem: 'Foo', ext: '.css.ts' }
  const match = basename.match(
    /^(?<stem>[^.]+)(?<test>\.test)?(?<ext>\.css\.ts|\.d\.ts|\.typecheck\.ts|\.tsx?|\.jsx?)$/
  );
  if (!match) return null;

  return {
    absolute: filename,
    relative,
    dirs,
    basename,
    stem: match.groups.stem,
    ext: match.groups.ext,
    isTest: Boolean(match.groups.test),
    layer: dirs[0],
    segment: dirs.at(-1),
  };
}

const isSliceLayer = (file) => SLICE_LAYERS.includes(file.layer);
const isInUiSegment = (file) => file.dirs.includes('ui');
const isInApiSegment = (file) => isSliceLayer(file) && file.segment === 'api';
const isComponentFile = (file) =>
  file.ext === '.tsx' && !file.isTest && PASCAL_CASE.test(file.stem);
const isPageIndex = (file) =>
  file.layer === 'pages' &&
  file.stem === 'index' &&
  file.ext === '.tsx' &&
  file.segment.endsWith('Page');

/** export 된 이름을 모두 수집해요. (export function / export const / export { a, b }) */
function collectExportedNames(program) {
  const names = new Set();
  for (const node of program.body) {
    if (node.type !== 'ExportNamedDeclaration') continue;
    const { declaration, specifiers } = node;
    if (declaration?.id?.name) names.add(declaration.id.name);
    if (declaration?.type === 'VariableDeclaration') {
      for (const d of declaration.declarations) {
        if (d.id.type === 'Identifier') names.add(d.id.name);
      }
    }
    for (const s of specifiers ?? []) {
      if (s.exported?.name) names.add(s.exported.name);
    }
  }
  return names;
}

const filenameConvention = {
  meta: {
    type: 'suggestion',
    docs: {
      description:
        '파일/디렉토리 이름이 레이어·세그먼트별 컨벤션을 따르는지 검사해요.',
    },
    messages: {
      sliceDir:
        "FSD 슬라이스 디렉토리 '{{name}}' 는 PascalCase 여야 해요. (예: Schedule, Crew)",
      pageDir:
        "페이지 디렉토리 '{{name}}' 는 'Page' 로 끝나는 PascalCase 여야 해요. (예: ScheduleDetailPage)",
      sharedUiDir:
        "shared/ui 하위 디렉토리 '{{name}}' 는 kebab-case 여야 해요. (예: bottom-sheet)",
      component:
        "컴포넌트 파일 '{{name}}' 는 PascalCase 여야 해요. (예: ScheduleListItem.tsx)",
      style:
        "스타일 파일 '{{name}}' 는 컴포넌트 이름과 같은 PascalCase + .css.ts 여야 해요. (예: ScheduleListItem.css.ts)",
      module:
        "'{{name}}' 는 camelCase 여야 해요. 유틸·훅·모델 파일은 camelCase 를 사용해요. (예: formatters.ts, useDebounce.ts)",
      api: "API 파일 '{{name}}' 는 HTTP 동사(get|post|put|patch|delete|update) + PascalCase 여야 해요. (예: getScheduleDetail.ts) 예외: index, types, keys, queries",
    },
    schema: [],
  },
  create(context) {
    return {
      Program(node) {
        const file = parseFilename(context);
        if (!file || file.ext === '.d.ts') return;

        const report = (messageId, name) =>
          context.report({
            node,
            loc: { line: 1, column: 0 },
            messageId,
            data: { name },
          });

        // 1) 디렉토리 이름
        if (
          isSliceLayer(file) &&
          file.dirs[1] &&
          !PASCAL_CASE.test(file.dirs[1])
        ) {
          report('sliceDir', file.dirs[1]);
        }
        if (file.layer === 'pages') {
          // pages/{Domain}/{Name}Page 또는 pages/{Name}Page
          const pageDir = file.dirs[1]?.endsWith('Page')
            ? file.dirs[1]
            : file.dirs[2];
          if (
            pageDir &&
            !(PASCAL_CASE.test(pageDir) && pageDir.endsWith('Page'))
          ) {
            report('pageDir', pageDir);
          }
        }
        if (file.layer === 'shared' && file.dirs[1] === 'ui' && file.dirs[2]) {
          if (!KEBAB_CASE.test(file.dirs[2]))
            report('sharedUiDir', file.dirs[2]);
        }

        if (file.stem === 'index') return;

        // 2) 스타일 파일: ui/, styles/, pages/ 안의 *.css.ts 는 PascalCase
        if (file.ext === '.css.ts') {
          const isComponentStyle =
            isInUiSegment(file) ||
            file.layer === 'pages' ||
            (isSliceLayer(file) && file.segment === 'styles');
          if (isComponentStyle && !PASCAL_CASE.test(file.stem)) {
            report('style', file.basename);
          }
          return;
        }

        // 3) API 파일: HTTP 동사 prefix
        if (isInApiSegment(file) && !file.isTest) {
          if (
            !API_RESERVED_FILES.has(file.stem) &&
            !API_VERB_PREFIX.test(file.stem)
          ) {
            report('api', file.basename);
          }
          return;
        }

        // 4) .tsx 컴포넌트 파일 (ui/ 세그먼트, pages/) 은 PascalCase, 훅은 예외
        const isComponentLocation =
          isInUiSegment(file) || file.layer === 'pages';
        if (file.ext === '.tsx' && isComponentLocation) {
          if (!PASCAL_CASE.test(file.stem) && !HOOK_NAME.test(file.stem)) {
            report('component', file.basename);
          }
          return;
        }

        // 5) 그 외 .ts 모듈 (lib, model, store 등) 은 camelCase
        //    constants / mocks 는 기존 kebab-case 파일이 있어 대상에서 제외해요.
        const isLooseLocation =
          file.dirs.includes('constants') ||
          file.dirs.includes('mocks') ||
          file.dirs.includes('mock');
        if (file.ext === '.ts' && !isLooseLocation) {
          // user.model.ts 처럼 접미사가 붙은 파일은 앞부분만 검사해요.
          if (!CAMEL_CASE.test(file.stem)) report('module', file.basename);
        }
      },
    };
  },
};

const exportMatchesFilename = {
  meta: {
    type: 'suggestion',
    docs: {
      description:
        '컴포넌트·페이지·훅·API 파일은 파일명과 같은 이름을 export 해야 해요.',
    },
    messages: {
      missing:
        "'{{file}}' 파일은 '{{expected}}' 를 export 해야 해요. 파일명과 대표 export 이름을 일치시켜 주세요.",
    },
    schema: [],
  },
  create(context) {
    return {
      'Program:exit'(node) {
        const file = parseFilename(context);
        if (!file || file.isTest) return;

        let expected = null;
        if (isPageIndex(file)) {
          expected = file.segment; // pages/Schedule/ScheduleDetailPage/index.tsx → ScheduleDetailPage
        } else if (
          isComponentFile(file) &&
          (isInUiSegment(file) || file.layer === 'pages')
        ) {
          expected = file.stem; // ui/ScheduleListItem.tsx → ScheduleListItem
        } else if (HOOK_NAME.test(file.stem) && /\.tsx?$/.test(file.ext)) {
          expected = file.stem; // useDebounce.ts → useDebounce
        } else if (isInApiSegment(file) && API_VERB_PREFIX.test(file.stem)) {
          expected = file.stem; // api/getScheduleDetail.ts → getScheduleDetail
        }
        if (!expected) return;

        if (!collectExportedNames(node).has(expected)) {
          context.report({
            node,
            loc: { line: 1, column: 0 },
            messageId: 'missing',
            data: { file: file.basename, expected },
          });
        }
      },
    };
  },
};

const styleFilePair = {
  meta: {
    type: 'suggestion',
    docs: {
      description:
        '*.css.ts 파일은 같은 이름의 컴포넌트(.tsx)와 짝을 이뤄야 해요.',
    },
    messages: {
      orphan:
        "'{{file}}' 와 짝이 되는 컴포넌트 '{{stem}}.tsx' 가 같은 디렉토리나 ../ui/ 에 없어요. 컴포넌트 이름과 스타일 파일 이름을 맞춰 주세요.",
    },
    schema: [],
  },
  create(context) {
    return {
      Program(node) {
        const file = parseFilename(context);
        if (!file || file.ext !== '.css.ts') return;
        // 전역 스타일(app/styles, shared/styles)은 컴포넌트와 짝이 없어요.
        if (!isSliceLayer(file) && !isInUiSegment(file)) return;

        const dir = path.dirname(file.absolute);
        const candidates = [
          path.join(dir, `${file.stem}.tsx`),
          path.join(dir, '..', 'ui', `${file.stem}.tsx`),
        ];
        if (!candidates.some((p) => fs.existsSync(p))) {
          context.report({
            node,
            loc: { line: 1, column: 0 },
            messageId: 'orphan',
            data: { file: file.basename, stem: file.stem },
          });
        }
      },
    };
  },
};

const useStateNaming = {
  meta: {
    type: 'suggestion',
    docs: {
      description:
        'useState 구조분해는 [value, setValue] 형태, boolean 상태는 is/has/should/can 접두사를 사용해요.',
    },
    messages: {
      setter:
        "useState setter 이름은 '{{expected}}' 여야 해요. (현재: '{{actual}}')",
      boolean:
        "boolean 상태 '{{name}}' 는 is/has/should/can/will/did/show 접두사로 시작해야 해요. (예: is{{capitalized}})",
    },
    schema: [],
  },
  create(context) {
    const isUseStateCall = (node) =>
      node?.type === 'CallExpression' &&
      ((node.callee.type === 'Identifier' && node.callee.name === 'useState') ||
        (node.callee.type === 'MemberExpression' &&
          node.callee.property.name === 'useState'));

    const isBooleanState = (call) => {
      const typeArg = (call.typeArguments ?? call.typeParameters)?.params?.[0];
      if (typeArg?.type === 'TSBooleanKeyword') return true;
      const init = call.arguments[0];
      return init?.type === 'Literal' && typeof init.value === 'boolean';
    };

    return {
      VariableDeclarator(node) {
        if (node.id.type !== 'ArrayPattern' || !isUseStateCall(node.init))
          return;
        const [value, setter] = node.id.elements;
        if (value?.type !== 'Identifier') return;

        const capitalized = value.name[0].toUpperCase() + value.name.slice(1);

        if (setter?.type === 'Identifier') {
          const expected = `set${capitalized}`;
          if (setter.name !== expected) {
            context.report({
              node: setter,
              messageId: 'setter',
              data: { expected, actual: setter.name },
            });
          }
        }

        if (isBooleanState(node.init) && !BOOLEAN_PREFIX.test(value.name)) {
          context.report({
            node: value,
            messageId: 'boolean',
            data: { name: value.name, capitalized },
          });
        }
      },
    };
  },
};

const noEnum = {
  meta: {
    type: 'suggestion',
    docs: {
      description: 'enum 대신 `as const` 객체와 유니온 타입을 사용해요.',
    },
    messages: {
      enum: "enum '{{name}}' 대신 `as const` 객체와 유니온 타입을 사용해요. (예: shared/constants/run-type.ts)",
    },
    schema: [],
  },
  create(context) {
    return {
      TSEnumDeclaration(node) {
        context.report({
          node,
          messageId: 'enum',
          data: { name: node.id.name },
        });
      },
    };
  },
};

export const conventionPlugin = {
  meta: { name: 'azit-convention' },
  rules: {
    'filename-convention': filenameConvention,
    'export-matches-filename': exportMatchesFilename,
    'style-file-pair': styleFilePair,
    'use-state-naming': useStateNaming,
    'no-enum': noEnum,
  },
};
