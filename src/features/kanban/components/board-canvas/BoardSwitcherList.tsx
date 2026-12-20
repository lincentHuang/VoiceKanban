"use client";

import React from "react";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
  Modifier,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { Board } from "@/core/types/task";
import { BoardSwitcherItem } from "./BoardSwitcherItem";

const restrictToVerticalAxis: Modifier = ({ transform }) => ({ ...transform, x: 0 });

interface Props {
  boards: Board[];
  activeBoardId?: string;
  onSelectBoard: (boardId: string) => void;
  onReorderBoards: (orderedIds: string[]) => void;
}

export const BoardSwitcherList: React.FC<Props> = ({ boards, activeBoardId, onSelectBoard, onReorderBoards }) => {
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 3 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );
  const ids = boards.map((b) => b.id);

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const from = ids.indexOf(String(active.id));
    const to = ids.indexOf(String(over.id));
    if (from === -1 || to === -1) return;
    onReorderBoards(arrayMove(ids, from, to));
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      modifiers={[restrictToVerticalAxis]}
      onDragEnd={handleDragEnd}
    >
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        <div className="max-h-60 overflow-y-auto overflow-x-hidden custom-scrollbar my-1">
          {boards.map((b) => (
            <BoardSwitcherItem
              key={b.id}
              board={b}
              isActive={b.id === activeBoardId}
              canReorder={boards.length > 1}
              onSelect={() => onSelectBoard(b.id)}
            />
          ))}
        </div>
      </SortableContext>
    </DndContext>
  );
};
