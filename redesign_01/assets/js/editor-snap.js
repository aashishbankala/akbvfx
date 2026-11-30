(() => {
  const GRID_SIZE = 8;
  const LINE_THRESHOLD = 7;

  const snapAxis = (anchors, delta, lines, gridOrigin) => {
    let closest = null;
    for (const line of lines) {
      for (const anchor of anchors) {
        const adjustment = line.value - (anchor + delta);
        if (Math.abs(adjustment) > LINE_THRESHOLD) continue;
        if (!closest || Math.abs(adjustment) < Math.abs(closest.adjustment)) {
          closest = { adjustment, guide: line };
        }
      }
    }
    if (closest) return { delta: delta + closest.adjustment, guide: closest.guide };

    const value = gridOrigin + Math.round((anchors[0] + delta - gridOrigin) / GRID_SIZE) * GRID_SIZE;
    return {
      delta: delta + value - (anchors[0] + delta),
      guide: { value, kind: "grid" },
    };
  };

  window.AKBVFX_snapDrag = ({ bounds, deltaX, deltaY, lines, origin, disabled = false }) => {
    if (disabled) return { x: deltaX, y: deltaY, guideX: null, guideY: null };
    const x = snapAxis(
      [bounds.left, bounds.right, (bounds.left + bounds.right) / 2],
      deltaX,
      lines.x,
      origin.x
    );
    const y = snapAxis(
      [bounds.top, bounds.bottom, (bounds.top + bounds.bottom) / 2],
      deltaY,
      lines.y,
      origin.y
    );
    return { x: x.delta, y: y.delta, guideX: x.guide, guideY: y.guide };
  };
})();
