export const sameSnapshot = <T extends object>(previous: T, next: T) =>
  (Object.keys(next) as Array<keyof T>).every((key) => Object.is(previous[key], next[key]));
