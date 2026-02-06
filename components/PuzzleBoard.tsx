
import React, { useRef, useEffect, useState, useCallback } from 'react';
import { PuzzleSettings, PuzzlePiece } from '../types';
import { createPiecePath, generatePieceShapes } from '../utils/puzzleLogic';
import { RefreshCw } from 'lucide-react';

interface Props {
  imageUrl: string;
  settings: PuzzleSettings;
}

const PuzzleBoard: React.FC<Props> = ({ imageUrl, settings }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [imageObj, setImageObj] = useState<HTMLImageElement | null>(null);
  const [pieces, setPieces] = useState<PuzzlePiece[]>([]);
  const requestRef = useRef<number>(null);
  
  const mouseRef = useRef<{ x: number, y: number }>({ x: -5000, y: -5000 });
  const [canvasRect, setCanvasRect] = useState<DOMRect | null>(null);

  const PADDING = 100;
  
  // --- 物理与视觉逻辑常量 ---
  const SENSE_RADIUS = 220;    
  const LOCK_RADIUS = 90;      
  const REVEAL_SPEED = 0.65;   
  const BASE_DECAY_RATE = 0.0012; 
  const LERP_SMOOTH = 0.15;    
  const SNAP_THRESHOLD = 0.92; // 瞬间切换为图片的阈值

  const getAverageColor = (img: HTMLImageElement, x: number, y: number, w: number, h: number): string => {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return '#cccccc';
    canvas.width = 1;
    canvas.height = 1;
    ctx.drawImage(img, x, y, w, h, 0, 0, 1, 1);
    const data = ctx.getImageData(0, 0, 1, 1).data;
    return `rgb(${data[0]}, ${data[1]}, ${data[2]})`;
  };

  useEffect(() => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = imageUrl;
    img.onload = () => {
      setImageObj(img);
      const shapes = generatePieceShapes(settings.rows, settings.cols);
      const pieceW = img.width / settings.cols;
      const pieceH = img.height / settings.rows;
      
      const newPieces: PuzzlePiece[] = [];
      for (let r = 0; r < settings.rows; r++) {
        for (let c = 0; c < settings.cols; c++) {
          const targetX = c * pieceW;
          const targetY = r * pieceH;
          const scatterX = targetX + (Math.random() - 0.5) * 600;
          const scatterY = targetY + (Math.random() - 0.5) * 600;
          const scatterRotation = (Math.random() - 0.5) * 2.5;

          newPieces.push({
            id: `${r}-${c}`,
            row: r,
            col: c,
            shape: shapes[r][c],
            targetX,
            targetY,
            scatterX,
            scatterY,
            currentX: scatterX,
            currentY: scatterY,
            scatterRotation,
            targetRotation: 0,
            currentRotation: scatterRotation,
            revealFactor: 0,
            dominantColor: getAverageColor(img, targetX, targetY, pieceW, pieceH)
          });
        }
      }
      setPieces(newPieces);
    };
  }, [imageUrl, settings.rows, settings.cols]);

  const update = useCallback(() => {
    setPieces(prevPieces => {
      let anyActive = false;
      const nextPieces = prevPieces.map(p => {
        const pw = (imageObj?.width || 0) / settings.cols;
        const ph = (imageObj?.height || 0) / settings.rows;
        const targetCenterX = p.targetX + PADDING + pw / 2;
        const targetCenterY = p.targetY + PADDING + ph / 2;

        const dx = mouseRef.current.x - targetCenterX;
        const dy = mouseRef.current.y - targetCenterY;
        const dist = Math.sqrt(dx * dx + dy * dy);

        let instantInfluence = 0;
        if (dist < LOCK_RADIUS) {
          instantInfluence = 1.0;
        } else if (dist < SENSE_RADIUS) {
          instantInfluence = 1.0 - (dist - LOCK_RADIUS) / (SENSE_RADIUS - LOCK_RADIUS);
        }

        let nextRevealFactor = p.revealFactor;
        if (instantInfluence > p.revealFactor) {
          nextRevealFactor += (instantInfluence - p.revealFactor) * REVEAL_SPEED;
          if (nextRevealFactor > 0.98) nextRevealFactor = 1.0;
        } else {
          const currentDecay = p.revealFactor > 0.8 ? BASE_DECAY_RATE * 0.4 : BASE_DECAY_RATE;
          nextRevealFactor = Math.max(0, p.revealFactor - currentDecay);
        }

        const desiredX = p.scatterX * (1 - nextRevealFactor) + p.targetX * nextRevealFactor;
        const desiredY = p.scatterY * (1 - nextRevealFactor) + p.targetY * nextRevealFactor;
        const desiredRot = p.scatterRotation * (1 - nextRevealFactor) + p.targetRotation * nextRevealFactor;

        const smoothX = p.currentX + (desiredX - p.currentX) * LERP_SMOOTH;
        const smoothY = p.currentY + (desiredY - p.currentY) * LERP_SMOOTH;
        const smoothRot = p.currentRotation + (desiredRot - p.currentRotation) * LERP_SMOOTH;

        if (nextRevealFactor > 0.001 || Math.abs(smoothX - desiredX) > 0.1) {
          anyActive = true;
          return { 
            ...p, 
            currentX: smoothX, 
            currentY: smoothY, 
            currentRotation: smoothRot, 
            revealFactor: nextRevealFactor 
          };
        }
        
        return { ...p, revealFactor: 0, currentX: p.scatterX, currentY: p.scatterY, currentRotation: p.scatterRotation };
      });

      return anyActive ? nextPieces : prevPieces;
    });

    requestRef.current = requestAnimationFrame(update);
  }, [imageObj, settings.cols, settings.rows]);

  useEffect(() => {
    requestRef.current = requestAnimationFrame(update);
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [update]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !imageObj || pieces.length === 0) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const internalWidth = imageObj.width + PADDING * 2;
    const internalHeight = imageObj.height + PADDING * 2;
    if (canvas.width !== internalWidth) canvas.width = internalWidth;
    if (canvas.height !== internalHeight) canvas.height = internalHeight;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // --- 背景底板绘制 ---

    // 1. 最下面那一层 (较大底座): #f5f3ef
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.04)';
    ctx.shadowBlur = 50;
    ctx.fillStyle = '#f5f3ef'; 
    ctx.roundRect(PADDING - 50, PADDING - 50, imageObj.width + 100, imageObj.height + 100, 48);
    ctx.fill();
    ctx.restore();

    // 2. 紧邻拼图底部的第一层 (较小内板): #f8f0e2
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.06)';
    ctx.shadowBlur = 20;
    ctx.fillStyle = '#f8f0e2';
    ctx.roundRect(PADDING - 25, PADDING - 25, imageObj.width + 50, imageObj.height + 50, 36);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.02)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();

    const pw = imageObj.width / settings.cols;
    const ph = imageObj.height / settings.rows;

    const sortedPieces = [...pieces].sort((a, b) => a.revealFactor - b.revealFactor);

    sortedPieces.forEach(p => {
      const x = p.currentX + PADDING;
      const y = p.currentY + PADDING;

      ctx.save();
      ctx.translate(x + pw / 2, y + ph / 2);
      ctx.rotate(p.currentRotation);
      ctx.translate(-(x + pw / 2), -(y + ph / 2));

      // 1. 动态阴影绘制 (越远越深)
      ctx.save();
      const sFactor = 1 - p.revealFactor;
      ctx.shadowColor = `rgba(0,0,0,${0.18 * sFactor + 0.05})`;
      ctx.shadowBlur = 2 + sFactor * 10;
      ctx.shadowOffsetY = 1 + sFactor * 6;
      createPiecePath(ctx, x, y, pw, ph, p.shape);
      ctx.fillStyle = p.dominantColor;
      ctx.fill();
      ctx.restore();

      // 2. 核心内容层
      ctx.save();
      createPiecePath(ctx, x, y, pw, ph, p.shape);
      ctx.clip();
      
      // 改为二元状态切换：未拼好显示纯色，拼好瞬间显示原图
      if (p.revealFactor > SNAP_THRESHOLD) {
        ctx.globalAlpha = 1.0;
        ctx.drawImage(imageObj, x - p.col * pw, y - p.row * ph);
      } else {
        ctx.fillStyle = p.dominantColor;
        ctx.fillRect(x - 5, y - 5, pw + 10, ph + 10);
      }
      ctx.restore();

      // 3. 增强型边缘描边 (1.4px 粗度)
      ctx.save();
      const baseAlpha = 0.25; 
      // 描边也随之变淡，当完全拼合时消失或变得极细
      const strokeAlpha = baseAlpha * Math.pow(1 - p.revealFactor, 0.5);
      
      ctx.strokeStyle = `rgba(0,0,0,${strokeAlpha})`;
      ctx.lineWidth = 1.4; 
      createPiecePath(ctx, x, y, pw, ph, p.shape);
      ctx.stroke();
      
      if (p.revealFactor < 0.98) {
        ctx.strokeStyle = `rgba(255,255,255,${0.2 * (1 - p.revealFactor)})`;
        ctx.lineWidth = 0.6; 
        ctx.stroke();
      }
      ctx.restore();

      ctx.restore();
    });

  }, [imageObj, pieces, settings]);

  const handleMouseMove = (e: React.MouseEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    setCanvasRect(rect);
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    mouseRef.current = {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY
    };
  };

  const handleMouseLeave = () => {
    mouseRef.current = { x: -5000, y: -5000 };
  };

  if (!imageObj) return (
    <div className="flex flex-col items-center justify-center p-20 text-stone-400 bg-stone-50 rounded-3xl border-2 border-dashed border-stone-200">
      <div className="w-12 h-12 border-4 border-amber-500 border-t-transparent rounded-full animate-spin mb-4"></div>
      <p className="font-medium font-handwriting italic">正在校准高灵敏磁场...</p>
    </div>
  );

  return (
    <div className="flex flex-col items-center gap-8 w-full animate-in fade-in duration-700">
      <div className="relative p-6 bg-stone-200/5 rounded-[4rem] shadow-inner overflow-hidden cursor-none select-none">
        <canvas
          ref={canvasRef}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          className="max-w-full h-auto drop-shadow-2xl"
        />
        
        {canvasRect && mouseRef.current.x > 0 && (
          <div 
            className="pointer-events-none fixed z-50 w-24 h-24 rounded-full border border-amber-400/20 bg-amber-400/5 backdrop-blur-[2px] flex items-center justify-center transition-transform duration-75"
            style={{ 
              left: (mouseRef.current.x / (canvasRef.current?.width || 1)) * canvasRect.width + canvasRect.left - 48,
              top: (mouseRef.current.y / (canvasRef.current?.height || 1)) * canvasRect.height + canvasRect.top - 48,
            }}
          >
            <div className="w-2.5 h-2.5 bg-amber-500 rounded-full shadow-[0_0_20px_#f59e0b]"></div>
            <div className="absolute inset-0 border border-amber-400/30 rounded-full animate-ping opacity-10"></div>
          </div>
        )}
      </div>
      
      <div className="flex flex-col items-center gap-2">
        <button 
          onClick={() => {
            setPieces(pieces.map(p => ({
              ...p,
              revealFactor: 0,
              scatterX: p.targetX + (Math.random() - 0.5) * 650,
              scatterY: p.targetY + (Math.random() - 0.5) * 650,
              scatterRotation: (Math.random() - 0.5) * 2.5,
              currentX: p.targetX + (Math.random() - 0.5) * 650,
              currentY: p.targetY + (Math.random() - 0.5) * 650,
            })));
          }}
          className="group px-12 py-4 bg-stone-900 text-stone-50 rounded-2xl font-bold hover:bg-amber-600 active:scale-95 transition-all flex items-center gap-4 shadow-xl shadow-stone-200"
        >
          <RefreshCw size={20} className="group-hover:rotate-180 transition-transform duration-700" />
          重置拼图磁场
        </button>
        <p className="text-[10px] text-stone-400 font-black uppercase tracking-widest animate-pulse mt-2">
          单色块接近目标时瞬间“归位”并显现原图
        </p>
      </div>
    </div>
  );
};

export default PuzzleBoard;
