/** The colors at the bottom of the page in the MS Paint theme, in the order they lie there. */
export const PAINT_COLORS = [
  '#000000',
  '#808080',
  '#800000',
  '#ff0000',
  '#808000',
  '#ffff00',
  '#008000',
  '#00ff00',
  '#000080',
  '#0000ff',
  '#800080',
  '#ffffff',
] as const;

export type PaintColor = (typeof PAINT_COLORS)[number];
