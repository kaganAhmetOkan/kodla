export function shallowEquals(
  obj1: Record<string, unknown>,
  obj2: Record<string, unknown>,
): boolean {
  const keys1 = Object.keys(obj1);
  const keys2 = Object.keys(obj2);

  if (keys1.length !== keys2.length) {
    return false;
  }

  for (const key in keys1) {
    if (keys1[key] !== keys2[key]) {
      return false;
    }
  }

  return true;
}
