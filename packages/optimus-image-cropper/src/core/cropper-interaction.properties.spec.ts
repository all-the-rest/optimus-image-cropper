import { gen, property } from '@anomaly/tear/pbt';
import { propTest } from '@anomaly/tear/pbt/vitest';
import { expect } from 'vitest';
import { OicCropperInteraction } from './cropper-interaction';
import type { OicCropRect } from './cropper.types';

const margin = gen.int({ min: 0, max: 40 });
const startRect = gen.record({ left: margin, right: margin, top: margin, bottom: margin }).map(
  ({ left, right, top, bottom }): OicCropRect => ({
    x: left / 100, y: top / 100, width: (100 - left - right) / 100, height: (100 - top - bottom) / 100,
  }),
);
const pointer = gen.int({ min: -50, max: 150 });
const handle = gen.constantFrom('nw' as const, 'ne' as const, 'sw' as const, 'se' as const);
const ratio = gen.constantFrom(null, 1, 4 / 3, 16 / 9);
const minWidth = 20 / 800;
const minHeight = 20 / 600;
const epsilon = 1e-10;

function expectInsideViewport(rect: OicCropRect): void {
  expect(rect.width).toBeGreaterThanOrEqual(minWidth - epsilon);
  expect(rect.height).toBeGreaterThanOrEqual(minHeight - epsilon);
  expect(rect.x).toBeGreaterThanOrEqual(-epsilon);
  expect(rect.y).toBeGreaterThanOrEqual(-epsilon);
  expect(rect.x + rect.width).toBeLessThanOrEqual(1 + epsilon);
  expect(rect.y + rect.height).toBeLessThanOrEqual(1 + epsilon);
}

propTest(
  'free resize stays within the viewport even when a captured pointer leaves it',
  { seed: 20261231, maxRuns: 200 },
  property(startRect, handle, pointer, pointer, (rect, corner, x, y) => {
    const interaction = new OicCropperInteraction();
    interaction.beginResize(corner, rect.x + (corner.endsWith('e') ? rect.width : 0),
      rect.y + (corner.startsWith('s') ? rect.height : 0), rect);
    expectInsideViewport(interaction.updateRect(x / 100, y / 100, 800, 600, null, minWidth, minHeight));
  }).example([{ x: 0, y: 0, width: 1, height: 1 }, 'nw', 0, -1]),
);

propTest(
  'moving retains crop dimensions and clamps the result within the viewport',
  { seed: 20261231, maxRuns: 200 },
  property(startRect, ratio, pointer, pointer, (rect, aspect, x, y) => {
    const interaction = new OicCropperInteraction();
    interaction.beginMove(rect.x + rect.width / 2, rect.y + rect.height / 2, rect);
    const next = interaction.updateRect(x / 100, y / 100, 800, 600, aspect, minWidth, minHeight);
    expectInsideViewport(next);
    expect(next.width).toBe(rect.width);
    expect(next.height).toBe(rect.height);
  }),
);
