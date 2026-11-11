export type PortalState = {
  scale: number;
  face: number;
  flash: number;
  p: number;
  /** Pointer parallax, -0.5..0.5 of the viewport (0 at rest / touch / reduced motion). */
  px: number;
  py: number;
};

export function createPortalState(): PortalState {
  return { scale: 0, face: 0, flash: 0, p: 0, px: 0, py: 0 };
}
