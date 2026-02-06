
import { PieceShape, EdgeType, PuzzlePiece } from '../types';

export const generatePieceShapes = (rows: number, cols: number): PieceShape[][] => {
  const shapes: PieceShape[][] = Array.from({ length: rows }, () => 
    Array.from({ length: cols }, () => ({
      top: EdgeType.FLAT,
      right: EdgeType.FLAT,
      bottom: EdgeType.FLAT,
      left: EdgeType.FLAT,
    }))
  );

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      // Top edge
      if (r > 0) {
        shapes[r][c].top = (shapes[r - 1][c].bottom === EdgeType.TAB ? EdgeType.BLANK : EdgeType.TAB);
      }
      
      // Left edge
      if (c > 0) {
        shapes[r][c].left = (shapes[r][c - 1].right === EdgeType.TAB ? EdgeType.BLANK : EdgeType.TAB);
      }

      // Right edge
      if (c < cols - 1) {
        shapes[r][c].right = Math.random() > 0.5 ? EdgeType.TAB : EdgeType.BLANK;
      }

      // Bottom edge
      if (r < rows - 1) {
        shapes[r][c].bottom = Math.random() > 0.5 ? EdgeType.TAB : EdgeType.BLANK;
      }
    }
  }

  return shapes;
};

export const createPiecePath = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  shape: PieceShape,
  tabSize: number = 0.2
): void => {
  const ts = Math.min(w, h) * tabSize;
  const cx = w * 0.5;
  const cy = h * 0.5;

  ctx.beginPath();
  ctx.moveTo(x, y);

  // Top Edge
  if (shape.top === EdgeType.FLAT) {
    ctx.lineTo(x + w, y);
  } else {
    const dir = shape.top === EdgeType.TAB ? -1 : 1;
    ctx.lineTo(x + cx - ts, y);
    ctx.bezierCurveTo(x + cx - ts, y + ts * dir, x + cx + ts, y + ts * dir, x + cx + ts, y);
    ctx.lineTo(x + w, y);
  }

  // Right Edge
  if (shape.right === EdgeType.FLAT) {
    ctx.lineTo(x + w, y + h);
  } else {
    const dir = shape.right === EdgeType.TAB ? 1 : -1;
    ctx.lineTo(x + w, y + cy - ts);
    ctx.bezierCurveTo(x + w + ts * dir, y + cy - ts, x + w + ts * dir, y + cy + ts, x + w, y + cy + ts);
    ctx.lineTo(x + w, y + h);
  }

  // Bottom Edge
  if (shape.bottom === EdgeType.FLAT) {
    ctx.lineTo(x, y + h);
  } else {
    const dir = shape.bottom === EdgeType.TAB ? 1 : -1;
    ctx.lineTo(x + cx + ts, y + h);
    ctx.bezierCurveTo(x + cx + ts, y + h + ts * dir, x + cx - ts, y + h + ts * dir, x + cx - ts, y + h);
    ctx.lineTo(x, y + h);
  }

  // Left Edge
  if (shape.left === EdgeType.FLAT) {
    ctx.lineTo(x, y);
  } else {
    const dir = shape.left === EdgeType.TAB ? -1 : 1;
    ctx.lineTo(x, y + cy + ts);
    ctx.bezierCurveTo(x + ts * dir, y + cy + ts, x + ts * dir, y + cy - ts, x, y + cy - ts);
    ctx.lineTo(x, y);
  }

  ctx.closePath();
};
