const fs = require('fs');
const path = require('path');

/**
 * Entity 파일에서 name 옵션이 없는 camelCase 프로퍼티 찾기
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
 * camelCase를 snake_case로 변환
 */
function camelToSnake(str) {
  return str.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);
}

/**
 * Entity 파일 검증
 */
function verifyEntityFile(filePath) {
  const content = fs.readFileSync(filePath, 'utf-8');
  const issues = [];

  // @Column 데코레이터를 찾아서 검사
  const columnRegex = /@Column\(([^)]*(?:\([^)]*\)[^)]*)*)\)\s*\n\s*(\w+)[\s:?]/g;
  let match;

  while ((match = columnRegex.exec(content)) !== null) {
    const decoratorContent = match[1];
    const propertyName = match[2];

    // camelCase인지 확인
    if (/^[a-z]/.test(propertyName) && /[A-Z]/.test(propertyName)) {
      const snakeCaseName = camelToSnake(propertyName);
      const hasNameOption = /name\s*:\s*['"`]/.test(decoratorContent);

      if (!hasNameOption) {
        issues.push({
          property: propertyName,
          suggestedName: snakeCaseName,
          line: content.substring(0, match.index).split('\n').length,
        });
      } else {
        // name 옵션이 있는지 확인하지만 올바른 값인지도 체크
        const nameMatch = decoratorContent.match(/name\s*:\s*['"`]([^'"`]+)['"`]/);
        if (nameMatch && nameMatch[1] !== snakeCaseName) {
          issues.push({
            property: propertyName,
            currentName: nameMatch[1],
            suggestedName: snakeCaseName,
            line: content.substring(0, match.index).split('\n').length,
            type: 'mismatch',
          });
        }
      }
    }
  }

  return issues;
}

/**
 * 모든 Entity 파일 검증
 */
function verifyAllEntities() {
  console.log('🔍 Verifying all entity files...\n');

  const entitiesDir = path.join(process.cwd(), 'libs', 'entities');
  const entityFiles = findEntityFiles(entitiesDir);

  console.log(`📋 Found ${entityFiles.length} entity files\n`);

  let totalIssues = 0;
  const fileIssues = [];

  for (const file of entityFiles) {
    const relativePath = path.relative(process.cwd(), file);
    const issues = verifyEntityFile(file);

    if (issues.length > 0) {
      console.log(`⚠️  ${relativePath}`);
      issues.forEach((issue) => {
        if (issue.type === 'mismatch') {
          console.log(
            `    Line ${issue.line}: ${issue.property} - name:'${issue.currentName}' should be '${issue.suggestedName}'`,
          );
        } else {
          console.log(
            `    Line ${issue.line}: ${issue.property} → missing name:'${issue.suggestedName}'`,
          );
        }
      });
      console.log('');
      totalIssues += issues.length;
      fileIssues.push({ file: relativePath, issues });
    }
  }

  if (totalIssues === 0) {
    console.log('✅ All entity files are correctly configured!');
  } else {
    console.log(`\n📊 Summary:`);
    console.log(`   Total files with issues: ${fileIssues.length}`);
    console.log(`   Total issues found: ${totalIssues}`);
  }

  return fileIssues;
}

// 실행
const issues = verifyAllEntities();

if (issues.length > 0) {
  const outputPath = path.join(process.cwd(), 'scripts/entity-issues.json');
  fs.writeFileSync(outputPath, JSON.stringify(issues, null, 2), 'utf-8');
  console.log(`\n💾 Issues saved to: scripts/entity-issues.json`);
  process.exit(1);
} else {
  console.log('\n✨ Done!');
  process.exit(0);
}
