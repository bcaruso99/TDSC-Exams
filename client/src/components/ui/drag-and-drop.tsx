import React, { useState } from 'react';

// Simple drag and drop implementation without external libraries
interface DragData {
  id: string;
  type: string;
  data: any;
}

interface DraggableStudentProps {
  student: any;
  children: React.ReactElement;
}

export function DraggableStudent({ student, children }: DraggableStudentProps) {
  const handleDragStart = (e: React.DragEvent) => {
    const dragData: DragData = {
      id: student.id,
      type: 'student',
      data: student,
    };
    e.dataTransfer.setData('text/plain', JSON.stringify(dragData));
    e.dataTransfer.effectAllowed = 'move';
    
    // Add dragging class for visual feedback
    setTimeout(() => {
      (e.target as HTMLElement).classList.add('dragging');
    }, 0);
  };

  const handleDragEnd = (e: React.DragEvent) => {
    (e.target as HTMLElement).classList.remove('dragging');
  };

  return React.cloneElement(children, {
    draggable: true,
    onDragStart: handleDragStart,
    onDragEnd: handleDragEnd,
    'data-student-id': student.id,
  });
}

interface DroppableExamSlotProps {
  onDrop: (studentData: any) => void;
  disabled?: boolean;
  children: React.ReactElement;
}

export function DroppableExamSlot({ onDrop, disabled = false, children }: DroppableExamSlotProps) {
  const [isDragOver, setIsDragOver] = useState(false);

  const handleDragOver = (e: React.DragEvent) => {
    if (disabled) return;
    
    // Check if this is a reorder operation by looking at the drag effect or types
    // Don't access getData during dragover as it's not reliable in all browsers
    const types = Array.from(e.dataTransfer.types);
    if (types.includes('application/reorder')) {
      return; // Let reorder events pass through
    }
    
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    if (disabled) return;
    
    // Only remove drag over if we're leaving the droppable area completely
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const x = e.clientX;
    const y = e.clientY;
    
    if (x < rect.left || x > rect.right || y < rect.top || y > rect.bottom) {
      setIsDragOver(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    if (disabled) return;
    
    // Check if this is a reorder operation
    const types = Array.from(e.dataTransfer.types);
    if (types.includes('application/reorder')) {
      return; // Let reorder events pass through
    }
    
    try {
      const dragDataStr = e.dataTransfer.getData('text/plain');
      const dragData: DragData = JSON.parse(dragDataStr);
      
      // Don't handle reorder events - let them bubble to the assignment components
      if (dragData.type === 'reorder') {
        return;
      }
      
      e.preventDefault();
      setIsDragOver(false);
      
      if (dragData.type === 'student') {
        onDrop(dragData.data);
      }
    } catch (error) {
      console.error('Failed to parse drag data:', error);
      e.preventDefault();
      setIsDragOver(false);
    }
  };

  return React.cloneElement(children, {
    onDragOver: handleDragOver,
    onDragLeave: handleDragLeave,
    onDrop: handleDrop,
    className: `${children.props.className || ''} ${isDragOver ? 'drag-over' : ''}`.trim(),
  });
}

// For future use with touch devices or more complex drag operations
export function useDragAndDrop() {
  const [draggedItem, setDraggedItem] = useState<DragData | null>(null);
  const [dropTarget, setDropTarget] = useState<string | null>(null);

  const startDrag = (item: DragData) => {
    setDraggedItem(item);
  };

  const endDrag = () => {
    setDraggedItem(null);
    setDropTarget(null);
  };

  const setTarget = (targetId: string | null) => {
    setDropTarget(targetId);
  };

  return {
    draggedItem,
    dropTarget,
    startDrag,
    endDrag,
    setTarget,
    isDragging: !!draggedItem,
  };
}
