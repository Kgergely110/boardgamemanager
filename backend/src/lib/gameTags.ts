export function getInitialGameTagIds(parentTagIds: string[], wishlistTagIds: string[]): string[] {
  return [...new Set([...parentTagIds, ...wishlistTagIds])];
}
