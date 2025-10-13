import * as fs from 'fs';
import * as path from 'path';
import { glob } from 'glob';

/**
 * camelCase를 snake_case로 변환
 */
function camelToSnake(str: string): string {
  return str.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);
}

/**
 * Entity 파일에서 camelCase 컬럼을 찾아서 snake_case로 변경
 */
async function fixColumnNames() {
  const entityFiles = await glob('libs/entities/**/*.entity.ts', { cwd: process.cwd() });

  console.log(`📋 Found ${entityFiles.length} entity files\n`);

  const changes: Array<{
    file: string;
    column: string;
    from: string;
    to: string;
  }> = [];

  for (const file of entityFiles) {
    const filePath = path.join(process.cwd(), file);
    let content = fs.readFileSync(filePath, 'utf-8');
    let modified = false;

    // @Column 데코레이터 찾기
    const columnRegex = /@Column\(([\s\S]*?)\)\s+(\w+):/g;
    let match;

    while ((match = columnRegex.exec(content)) !== null) {
      const columnOptions = match[1];
      const propertyName = match[2];

      // camelCase인지 확인 (첫 글자가 소문자이고 대문자가 포함되어 있으면)
      if (/^[a-z]/.test(propertyName) && /[A-Z]/.test(propertyName)) {
        const snakeCaseName = camelToSnake(propertyName);

        // 이미 name 옵션이 있는지 확인
        const hasNameOption = /name:\s*['"`]/.test(columnOptions);

        if (!hasNameOption) {
          // name 옵션 추가
          const updatedOptions = columnOptions.trim()
            ? `{ name: '${snakeCaseName}', ${columnOptions.trim().replace(/^{|}$/g, '').trim()} }`
            : `{ name: '${snakeCaseName}' }`;

          const oldDecorator = `@Column(${columnOptions})`;
          const newDecorator = `@Column(${updatedOptions})`;

          content = content.replace(oldDecorator, newDecorator);
          modified = true;

          changes.push({
            file,
            column: propertyName,
            from: propertyName,
            to: snakeCaseName,
          });

          console.log(`  ✓ ${propertyName} → ${snakeCaseName}`);
        }
      }
    }

    // @Index 데코레이터 처리
    const indexRegex = /@Index\(\['(\w+)'\]/g;
    while ((match = indexRegex.exec(content)) !== null) {
      const indexColumn = match[1];
      if (/^[a-z]/.test(indexColumn) && /[A-Z]/.test(indexColumn)) {
        const snakeCaseName = camelToSnake(indexColumn);
        content = content.replace(`['${indexColumn}']`, `['${snakeCaseName}']`);
        modified = true;
      }
    }

    if (modified) {
      fs.writeFileSync(filePath, content, 'utf-8');
      console.log(`✅ Updated: ${file}\n`);
    }
  }

  console.log(`\n📊 Summary:`);
  console.log(`   Total files processed: ${entityFiles.length}`);
  console.log(`   Total columns changed: ${changes.length}`);

  // 변경 사항을 JSON 파일로 저장
  fs.writeFileSync(
    path.join(process.cwd(), 'scripts/column-changes.json'),
    JSON.stringify(changes, null, 2),
    'utf-8',
  );

  console.log(`\n💾 Changes saved to: scripts/column-changes.json`);
}

fixColumnNames().catch(console.error);
