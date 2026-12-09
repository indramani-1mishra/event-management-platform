export function slugifyText(input: string): string {
  const normalized = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');

  return normalized || 'event';
}

export async function generateUniqueSlug(
  sourceText: string,
  slugExists: (candidate: string) => Promise<boolean>
): Promise<string> {
  const baseSlug = slugifyText(sourceText);

  if (!(await slugExists(baseSlug))) {
    return baseSlug;
  }

  let counter = 2;
  while (counter <= 1000) {
    const candidate = `${baseSlug}-${counter}`;
    if (!(await slugExists(candidate))) {
      return candidate;
    }
    counter += 1;
  }

  return `${baseSlug}-${Date.now()}`;
}
