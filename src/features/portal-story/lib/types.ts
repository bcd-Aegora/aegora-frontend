export type PortalState = {
  scale: number;
  face: number;
  flash: number;
  p: number;
};

export function createPortalState(): PortalState {
  return { scale: 0, face: 0, flash: 0, p: 0 };
}
