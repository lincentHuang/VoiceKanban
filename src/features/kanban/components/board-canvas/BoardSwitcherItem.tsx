"use client";

import React from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Check, GripVertical } from "lucide-react";
import { Board } from "@/core/types/task";
import { cn } from "@/core/utils/cn";

interface Props {
  board: Board;
  isActive: boolean;
  canReorder: boolean;
  onSelect: () => void;
}

export const BoardSwitcherItem: React.FC<Props> = ({ board, isActive, canReorder, onSelect }) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: board.id,
    disabled: !canReorder,
  });

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn(
        "relative px-2.5 py-1.5 flex items-center justify-between text-xs hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer select-none",
        isActive && "text-orange-600 dark:text-orange-400 font-bold bg-orange-50/60 dark:bg-orange-950/30",
        isDragging && "z-10 bg-white dark:bg-slate-800 shadow-lg ring-1 ring-orange-400"
      )}
      onClick={onSelect}
    >
      <span className="flex items-center gap-2 min-w-0 pr-2">
        {canReorder && (
          <button
            type="button"
            {...attributes}
            {...listeners}
            onClick={(e) => e.stopPropagation()}
            className="shrink-0 -ml-1.5 -mr-1 -my-1.5 px-1 py-2 text-slate-400 hover:text-orange-500 cursor-grab active:cursor-grabbing touch-none"
            title="按住拖曳調整看板順序"
            aria-label={`調整「${board.name}」的順序`}
          >
            <GripVertical className="w-3.5 h-3.5" />
          </button>
        )}
        <span className="shrink-0">{board.icon || "📌"}</span>
        <span className="truncate max-w-[120px]">{board.name}</span>
        {board.isShared && (
          <span className="px-1.5 py-0.2 rounded text-[10px] bg-orange-100 dark:bg-orange-950 text-orange-600 dark:text-orange-400 font-bold shrink-0">
            👥 協作
          </span>
        )}
      </span>

      {isActive && <Check className="w-3.5 h-3.5 text-orange-600 dark:text-orange-400 shrink-0 ml-1" />}
    </div>
  );
};
