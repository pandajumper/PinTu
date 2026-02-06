
export interface PuzzlePiece {
  id: string;
  row: number;
  col: number;
  shape: PieceShape;
  currentX: number;
  currentY: number;
  // 目标位置
  targetX: number;
  targetY: number;
  // 初始散落位置
  scatterX: number;
  scatterY: number;
  // 旋转状态
  currentRotation: number;
  targetRotation: number;
  scatterRotation: number;
  
  // 核心：拼合记忆因子 (0.0 - 1.0)
  revealFactor: number;
  
  dominantColor: string;
}

export interface PieceShape {
  top: EdgeType;
  right: EdgeType;
  bottom: EdgeType;
  left: EdgeType;
}

export enum EdgeType {
  FLAT = 0,
  TAB = 1,
  BLANK = -1
}

export interface PuzzleSettings {
  rows: number;
  cols: number;
  showOutline: boolean;
  difficulty: 'easy' | 'medium' | 'hard';
}
