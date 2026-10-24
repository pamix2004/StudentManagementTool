"use client";

import { useState } from "react";
import {
  DndContext,
  DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  horizontalListSortingStrategy,
  sortableKeyboardCoordinates,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

export type KanbanColumnData = {
  id: number;
  title: string;
  wipLimit: number | null;
};

function SortableColumn({ column }: { column: KanbanColumnData }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: column.id,
  });

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={`flex w-64 shrink-0 flex-col rounded-md border bg-sand ${
        isDragging ? "z-10 border-accent opacity-80" : "border-peach"
      }`}
    >
      <div
        {...attributes}
        {...listeners}
        className="flex cursor-grab items-center justify-between border-b border-peach px-3 py-2 active:cursor-grabbing"
      >
        <span className="font-medium text-stone-800">{column.title}</span>
        <span className="text-xs text-stone-600">
          {column.wipLimit === null ? "0" : `0 / ${column.wipLimit}`}
        </span>
      </div>
      <div className="flex-1 overflow-y-auto p-3 text-sm text-stone-500">No tasks</div>
    </div>
  );
}

export default function KanbanBoardColumns({ columns }: { columns: KanbanColumnData[] }) {
  const [orderedColumns, setOrderedColumns] = useState(columns);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    setOrderedColumns((current) => {
      const oldIndex = current.findIndex((c) => c.id === active.id);
      const newIndex = current.findIndex((c) => c.id === over.id);
      return arrayMove(current, oldIndex, newIndex);
    });
  }

  return (
    <DndContext id="kanban-columns" sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
      <SortableContext items={orderedColumns.map((c) => c.id)} strategy={horizontalListSortingStrategy}>
        <div className="flex h-[calc(100dvh-12rem)] min-h-80 gap-3 overflow-x-auto pb-2">
          {orderedColumns.map((column) => (
            <SortableColumn key={column.id} column={column} />
          ))}
        </div>
      </SortableContext>
    </DndContext>
  );
}
