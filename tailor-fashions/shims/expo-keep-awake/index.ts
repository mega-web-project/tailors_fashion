export const ExpoKeepAwakeTag = 'ExpoKeepAwakeDefaultTag';

export async function isAvailableAsync(): Promise<boolean> {
  return false;
}

export function useKeepAwake(): void {}

export async function activateKeepAwakeAsync(): Promise<void> {}

export async function deactivateKeepAwake(): Promise<void> {}

export function activateKeepAwake(): Promise<void> {
  return activateKeepAwakeAsync();
}

export function addListener(): { remove: () => void } {
  return { remove: () => {} };
}
