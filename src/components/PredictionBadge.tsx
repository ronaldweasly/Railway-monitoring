/**
 * PredictionBadge — shows real-time ML prediction status for a train.
 * Displays as a small pill alongside train info.
 */
import React from 'react';
import { Brain } from 'lucide-react';

interface PredictionBadgeProps {
  predictionClass: number;
  predictionLabel: string;
  confidence: number;
}

const CLASS_STYLES: Record<number, { bg: string; text: string; ring: string }> = {
  0: { bg: 'bg-green-500/20', text: 'text-green-400', ring: 'ring-green-500/30' },
  1: { bg: 'bg-orange-500/20', text: 'text-orange-400', ring: 'ring-orange-500/30' },
  2: { bg: 'bg-red-500/20', text: 'text-red-400', ring: 'ring-red-500/30' },
  3: { bg: 'bg-yellow-500/20', text: 'text-yellow-400', ring: 'ring-yellow-500/30' },
};

export const PredictionBadge: React.FC<PredictionBadgeProps> = ({
  predictionClass,
  predictionLabel,
  confidence,
}) => {
  const style = CLASS_STYLES[predictionClass] ?? CLASS_STYLES[0];
  const pct = Math.round(confidence * 100);

  return (
    <div
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-semibold ring-1 ${style.bg} ${style.text} ${style.ring}`}
      title={`${predictionLabel} (${pct}% confidence)`}
    >
      <Brain className="h-3 w-3" />
      <span className="truncate max-w-[120px]">{predictionLabel}</span>
      <span className="opacity-70">{pct}%</span>
    </div>
  );
};
