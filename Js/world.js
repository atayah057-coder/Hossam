window.WORLD_DATA = {
  // حدود المشي المبدئية (بنعدلها بدقة بعد ما نركب صورة خريطة كافيه ليالي)
  walkBounds: {
    minX: 120,
    maxX: 1480,
    minY: 260,
    maxY: 820
  },
  clampPosition(x, y) {
    const b = this.walkBounds;
    return {
      x: Math.max(b.minX, Math.min(b.maxX, x)),
      y: Math.max(b.minY, Math.min(b.maxY, y))
    };
  }
};
