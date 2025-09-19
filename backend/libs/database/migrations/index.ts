// Migration utilities
export const generateMigrationName = (description: string): string => {
  const timestamp = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14);
  const name = description.toLowerCase().replace(/\s+/g, '_');
  return `${timestamp}_${name}`;
};

export const getMigrationPath = (name: string): string => {
  return `src/migrations/${name}.ts`;
};
