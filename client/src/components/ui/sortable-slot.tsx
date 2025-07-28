import { useState, useRef } from "react";
import { GripVertical } from "lucide-react";

interface SortableSlotProps {
  slot: any;
  index: number;
  onDragStart: (index: number) => void;
  onDragOver: (e: React.DragEvent, index: number) => void;
  onDrop: (e: React.DragEvent, index: number) => void;
  onDragEnd: () => void;
  isDragging: boolean;
  isOver: boolean;
  children: React.ReactNode;
}

export function SortableSlot({
  slot,
  index,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
  isDragging,
  isOver,
  children,
}: SortableSlotProps) {
  const dragRef = useRef<HTMLDivElement>(null);

  const handleDragStart = (e: React.DragEvent) => {
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", index.toString());
    onDragStart(index);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    onDragOver(e, index);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    onDrop(e, index);
  };

  return (
    <div
      ref={dragRef}
      draggable
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
      onDragEnd={onDragEnd}
      className={`
        relative group transition-all duration-200
        ${isDragging ? 'opacity-50 transform scale-95' : ''}
        ${isOver ? 'transform translate-y-1' : ''}
      `}
      data-testid={`sortable-slot-${slot.id}`}
    >
      {/* Drag Handle */}
      <div className="absolute left-2 top-4 z-10 opacity-0 group-hover:opacity-100 transition-opacity cursor-grab active:cursor-grabbing">
        <GripVertical className="h-5 w-5 text-gray-400" />
      </div>

      {/* Drop indicator */}
      {isOver && (
        <div className="absolute top-0 left-0 right-0 h-1 bg-blue-500 rounded-full z-20" />
      )}

      {/* Slot content with left padding for drag handle */}
      <div className="pl-8">
        {children}
      </div>
    </div>
  );
}