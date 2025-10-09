const fs = require('fs');
const path = require('path');

/**
 * camelCase를 snake_case로 변환
 */
function camelToSnake(str) {
  return str.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);
}

/**
 * 디렉토리에서 모든 .entity.ts 파일 찾기
 */
function findEntityFiles(dir, fileList = []) {
  const files = fs.readdirSync(dir);

  files.forEach((file) => {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);

    if (stat.isDirectory()) {
      findEntityFiles(filePath, fileList);
    } else if (file.endsWith('.entity.ts')) {
      fileList.push(filePath);
    }
  });

  return fileList;
}

/**
 * @Column 데코레이터에 name 옵션 추가
 */
function addNameOption(decoratorContent, columnName, snakeCaseName) {
  const trimmed = decoratorContent.trim();

  // 이미 name 옵션이 있는지 확인
  if (/name\s*:\s*['"`]/.test(trimmed)) {
    return null; // 이미 name이 있으면 수정하지 않음
  }

  // 빈 객체이거나 옵션이 없는 경우
  if (trimmed === '' || trimmed === '{}') {
    return `{ name: '${snakeCaseName}' }`;
  }

  // 기존 옵션이 있는 경우
  if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
    const innerContent = trimmed.slice(1, -1).trim();
    if (innerContent === '') {
      return `{ name: '${snakeCaseName}' }`;
    }
    return `{ name: '${snakeCaseName}', ${innerContent} }`;
  }

  // 중괄호가 없는 경우 (단일 옵션)
  return `{ name: '${snakeCaseName}', ${trimmed} }`;
}

/**
 * Entity 파일 처리
 */
function fixEntityFile(filePath) {
  let content = fs.readFileSync(filePath, 'utf-8');
  const originalContent = content;
  const changes = [];

  // @Column 데코레이터를 찾아서 처리
  const columnRegex = /@Column\(([^)]*(?:\([^)]*\)[^)]*)*)\)\s*\n\s*(\w+)[\s:?]/g;
  let match;
  const replacements = [];

  while ((match = columnRegex.exec(content)) !== null) {
    const decoratorContent = match[1];
    const propertyName = match[2];

    // camelCase인지 확인
    if (/^[a-z]/.test(propertyName) && /[A-Z]/.test(propertyName)) {
      const snakeCaseName = camelToSnake(propertyName);
      const newDecoratorContent = addNameOption(decoratorContent, propertyName, snakeCaseName);

      if (newDecoratorContent !== null) {
        replacements.push({
          from: `@Column(${decoratorContent})`,
          to: `@Column(${newDecoratorContent})`,
          property: propertyName,
          snakeName: snakeCaseName,
        });

        changes.push({
          property: propertyName,
          from: propertyName,
          to: snakeCaseName,
        });

        console.log(`    ✓ ${propertyName} → ${snakeCaseName}`);
      }
    }
  }

  // 모든 치환 수행
  for (const replacement of replacements) {
    content = content.replace(replacement.from, replacement.to);
  }

  if (changes.length > 0) {
    fs.writeFileSync(filePath, content, 'utf-8');
    return changes;
  }

  return [];
}

/**
 * 모든 Entity 파일 처리
 */
async function fixAllEntities() {
  console.log('🔍 Searching for entity files...\n');

  const entitiesDir = path.join(process.cwd(), 'libs', 'entities');
  const entityFiles = findEntityFiles(entitiesDir);

  console.log(`📋 Found ${entityFiles.length} entity files\n`);

  const allChanges = [];
  let filesModified = 0;

  for (const file of entityFiles) {
    const relativePath = path.relative(process.cwd(), file);
    console.log(`\n📄 Processing: ${relativePath}`);

    const changes = fixEntityFile(file);

    if (changes.length > 0) {
      filesModified++;
      allChanges.push({
        file: relativePath,
        changes,
      });
      console.log(`  ✅ Modified ${changes.length} column(s)`);
    } else {
      console.log(`  ⏭️  No changes needed`);
    }
  }

  console.log(`\n\n📊 Summary:`);
  console.log(`   Total files scanned: ${entityFiles.length}`);
  console.log(`   Files modified: ${filesModified}`);
  console.log(
    `   Total columns changed: ${allChanges.reduce((sum, f) => sum + f.changes.length, 0)}`,
  );

  // 변경 사항을 JSON 파일로 저장
  const outputPath = path.join(process.cwd(), 'scripts/column-changes.json');
  fs.writeFileSync(outputPath, JSON.stringify(allChanges, null, 2), 'utf-8');

  console.log(`\n💾 Changes saved to: scripts/column-changes.json`);
  console.log(`\n✨ Done!`);
}

fixAllEntities().catch((error) => {
  console.error('❌ Error:', error);
  process.exit(1);
});
