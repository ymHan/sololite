import { DefaultNamingStrategy, NamingStrategyInterface } from 'typeorm';

/**
 * camelCase를 snake_case로 변환하는 헬퍼 함수
 */
function toSnakeCase(str: string): string {
  return str
    .replace(/([A-Z])/g, (letter) => `_${letter.toLowerCase()}`)
    .replace(/^_/, '');
}

/**
 * Snake Case Naming Strategy
 * 
 * TypeORM의 모든 테이블명, 컬럼명을 snake_case로 변환하는 전략
 * 
 * @example
 * createdAt -> created_at
 * userId -> user_id
 * isActive -> is_active
 */
export class SnakeNamingStrategy extends DefaultNamingStrategy implements NamingStrategyInterface {
  /**
   * 테이블명을 snake_case로 변환
   */
  override tableName(className: string, customName: string): string {
    return customName ? customName : toSnakeCase(className);
  }

  /**
   * 컬럼명을 snake_case로 변환
   */
  override columnName(propertyName: string, customName: string, embeddedPrefixes: string[]): string {
    return toSnakeCase(embeddedPrefixes.join('_')) + (customName ? customName : toSnakeCase(propertyName));
  }

  /**
   * 관계 컬럼명을 snake_case로 변환
   */
  override relationName(propertyName: string): string {
    return toSnakeCase(propertyName);
  }

  /**
   * 조인 컬럼명을 snake_case로 변환
   */
  override joinColumnName(relationName: string, referencedColumnName: string): string {
    return toSnakeCase(relationName + '_' + referencedColumnName);
  }

  /**
   * 조인 테이블명을 snake_case로 변환
   */
  override joinTableName(
    firstTableName: string,
    secondTableName: string,
    firstPropertyName: string,
    secondPropertyName: string,
  ): string {
    return toSnakeCase(firstTableName + '_' + firstPropertyName.replace(/\./gi, '_') + '_' + secondTableName);
  }

  /**
   * 조인 테이블 컬럼명을 snake_case로 변환
   */
  override joinTableColumnName(tableName: string, propertyName: string, columnName?: string): string {
    return toSnakeCase(tableName + '_' + (columnName ? columnName : propertyName));
  }

  /**
   * 클래스 테이블 상속 패턴의 컬럼명을 snake_case로 변환
   */
  classTableInheritanceParentColumnName(parentTableName: any, parentTableIdPropertyName: any): string {
    return toSnakeCase(parentTableName + '_' + parentTableIdPropertyName);
  }

  /**
   * 복합 외래키 컬럼명을 snake_case로 변환
   */
  eagerJoinRelationAlias(alias: string, propertyPath: string): string {
    return alias + '__' + propertyPath.replace('.', '_');
  }
}

