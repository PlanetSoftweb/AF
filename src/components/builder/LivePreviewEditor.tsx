import { useState } from 'react';
import { DndContext, closestCenter, DragEndEvent, DragOverlay } from '@dnd-kit/core';
import { arrayMove, SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { 
  GripVertical, 
  X, 
  Copy, 
  Settings2,
  Pencil,
  Check
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface LivePreviewEditorProps {
  elements: any[];
  style: any;
  onUpdateElement: (id: string, updates: any) => void;
  onRemoveElement: (id: string) => void;
  onDuplicateElement: (element: any) => void;
  onReorderElements: (elements: any[]) => void;
  onSelectElement: (element: any) => void;
  selectedElement: any;
  onAddElementAtIndex?: (element: any, index: number) => void;
}

const EditableElement = ({ 
  element, 
  style,
  onUpdate,
  onRemove,
  onDuplicate,
  onSelect,
  isSelected
}: any) => {
  const [isHovered, setIsHovered] = useState(false);
  const [isEditingLabel, setIsEditingLabel] = useState(false);
  const [labelValue, setLabelValue] = useState(element.label);

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: element.id });

  const elementStyle = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const renderInput = () => {
    const baseClasses = 'w-full px-4 py-3 border-2 rounded-lg transition-all';
    const hoverClasses = isHovered || isSelected ? 'border-blue-400 bg-blue-50/10' : 'border-gray-300';
    
    const inputStyles = {
      borderRadius: element.style?.borderRadius ? `${element.style.borderRadius}px` : style.borderRadius,
      padding: element.style?.padding ? `${element.style.padding}px` : undefined,
      backgroundColor: element.style?.backgroundColor,
      color: element.style?.textColor || style.textColor,
      textAlign: element.style?.textAlign || 'left',
      borderColor: element.style?.borderColor,
      borderWidth: element.style?.borderWidth ? `${element.style.borderWidth}px` : undefined,
    };

    switch (element.type) {
      case 'text':
      case 'email':
      case 'number':
      case 'phone':
        return (
          <input
            type={element.type}
            placeholder={element.placeholder}
            className={`${baseClasses} ${hoverClasses}`}
            style={inputStyles}
            disabled
          />
        );

      case 'textarea':
        return (
          <textarea
            placeholder={element.placeholder}
            className={`${baseClasses} ${hoverClasses}`}
            rows={4}
            style={inputStyles}
            disabled
          />
        );

      case 'select':
        return (
          <select className={`${baseClasses} ${hoverClasses}`} style={inputStyles} disabled>
            <option value="">Select an option</option>
            {element.options?.map((option: string, index: number) => (
              <option key={index} value={option}>{option}</option>
            ))}
          </select>
        );

      case 'radio':
        return (
          <div className="space-y-2">
            {element.options?.map((option: string, index: number) => (
              <label key={index} className="flex items-center gap-2 cursor-pointer" style={{ color: style.textColor }}>
                <div className={`w-5 h-5 rounded-full border-2 ${isHovered || isSelected ? 'border-blue-500' : 'border-gray-300'}`}></div>
                <span>{option}</span>
              </label>
            ))}
          </div>
        );

      case 'checkbox':
        return (
          <div className="space-y-2">
            {element.options?.map((option: string, index: number) => (
              <label key={index} className="flex items-center gap-2 cursor-pointer" style={{ color: style.textColor }}>
                <div className={`w-5 h-5 rounded border-2 ${isHovered || isSelected ? 'border-blue-500' : 'border-gray-300'}`}></div>
                <span>{option}</span>
              </label>
            ))}
          </div>
        );

      case 'date':
        return <input type="date" className={`${baseClasses} ${hoverClasses}`} style={inputStyles} disabled />;

      case 'time':
        return <input type="time" className={`${baseClasses} ${hoverClasses}`} style={inputStyles} disabled />;

      case 'file':
        return (
          <div className={`${baseClasses} ${hoverClasses} py-8 text-center`} style={inputStyles}>
            <p className="text-gray-500">📎 Click to upload file</p>
          </div>
        );

      case 'rating':
        return (
          <div className="flex gap-2">
            {[1, 2, 3, 4, 5].map((star) => (
              <span key={star} className={`text-3xl ${isHovered || isSelected ? 'text-yellow-400' : 'text-gray-300'}`}>★</span>
            ))}
          </div>
        );

      case 'heading':
        return (
          <h2 
            className="text-3xl font-bold" 
            style={{ 
              color: element.style?.textColor || style.textColor,
              textAlign: element.style?.textAlign || 'left'
            }}
          >
            {element.label}
          </h2>
        );

      case 'paragraph':
        return (
          <p 
            className="text-gray-600 leading-relaxed" 
            style={{ 
              color: element.style?.textColor || style.textColor,
              textAlign: element.style?.textAlign || 'left'
            }}
          >
            {element.content}
          </p>
        );

      case 'divider':
        return (
          <div 
            className={`h-px ${isHovered || isSelected ? 'bg-blue-400' : 'bg-gray-300'}`}
            style={{
              height: element.style?.borderWidth ? `${element.style.borderWidth}px` : '1px',
              backgroundColor: element.style?.borderColor,
            }}
          />
        );

      default:
        return null;
    }
  };

  return (
    <div
      ref={setNodeRef}
      style={elementStyle}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(element);
      }}
      className={`relative mb-6 group cursor-pointer transition-all ${isDragging ? 'opacity-50' : ''} ${
        isSelected 
          ? 'ring-2 ring-blue-500 rounded-lg p-2 -m-2 bg-blue-50/30 shadow-lg' 
          : 'hover:ring-2 hover:ring-blue-300/50 hover:rounded-lg hover:p-1 hover:-m-1'
      }`}
    >
      {/* Figma-Style Compact Toolbar */}
      <AnimatePresence>
        {(isHovered || isSelected) && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.1 }}
            className="absolute -top-9 left-0 z-30"
          >
            <div className="flex items-center gap-0.5 bg-blue-600 rounded-md shadow-lg px-1 py-1">
              <button
                {...attributes}
                {...listeners}
                className="p-1 hover:bg-blue-700 rounded cursor-grab active:cursor-grabbing"
                title="Drag"
              >
                <GripVertical className="h-3.5 w-3.5 text-white" />
              </button>
              
              {element.type !== 'divider' && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsEditingLabel(true);
                  }}
                  className="p-1 hover:bg-blue-700 rounded"
                  title="Edit"
                >
                  <Pencil className="h-3.5 w-3.5 text-white" />
                </button>
              )}

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onDuplicate(element);
                }}
                className="p-1 hover:bg-blue-700 rounded"
                title="Duplicate"
              >
                <Copy className="h-3.5 w-3.5 text-white" />
              </button>

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onSelect(element);
                }}
                className="p-1 hover:bg-blue-700 rounded"
                title="Settings"
              >
                <Settings2 className="h-3.5 w-3.5 text-white" />
              </button>

              <div className="w-px h-4 bg-blue-500"></div>

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onRemove(element.id);
                }}
                className="p-1 hover:bg-red-600 rounded"
                title="Delete"
              >
                <X className="h-3.5 w-3.5 text-white" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Label */}
      {element.type !== 'heading' && element.type !== 'paragraph' && element.type !== 'divider' && (
        <div className="mb-3">
          {isEditingLabel ? (
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={labelValue}
                onChange={(e) => setLabelValue(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    onUpdate(element.id, { label: labelValue });
                    setIsEditingLabel(false);
                  }
                  if (e.key === 'Escape') {
                    setIsEditingLabel(false);
                    setLabelValue(element.label);
                  }
                }}
                className="flex-1 px-3 py-2 border-2 border-blue-500 rounded-lg focus:outline-none"
                autoFocus
              />
              <button
                onClick={() => {
                  onUpdate(element.id, { label: labelValue });
                  setIsEditingLabel(false);
                }}
                className="p-2 bg-blue-600 text-white rounded-lg"
              >
                <Check className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <label 
              className={`block font-semibold ${isHovered || isSelected ? 'text-blue-600' : ''}`}
              style={{ 
                fontFamily: style.fontFamily,
                color: isHovered || isSelected ? undefined : style.textColor
              }}
            >
              {element.label}
              {element.required && <span className="text-red-500 ml-1">*</span>}
            </label>
          )}
        </div>
      )}

      {/* Input */}
      {renderInput()}
    </div>
  );
};

export const LivePreviewEditor: React.FC<LivePreviewEditorProps> = ({
  elements,
  style,
  onUpdateElement,
  onRemoveElement,
  onDuplicateElement,
  onReorderElements,
  onSelectElement,
  selectedElement,
  onAddElementAtIndex,
}) => {
  const [draggedElement, setDraggedElement] = useState<any>(null);
  const [dropIndex, setDropIndex] = useState<number | null>(null);

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setDraggedElement(null);
    
    if (over && active.id !== over.id) {
      const oldIndex = elements.findIndex((e) => e.id === active.id);
      const newIndex = elements.findIndex((e) => e.id === over.id);
      
      if (oldIndex !== -1 && newIndex !== -1) {
        const newElements = arrayMove(elements, oldIndex, newIndex);
        onReorderElements(newElements);
      }
    }
  };

  const getBackgroundStyle = () => {
    if (style.backgroundGradient?.enabled) {
      return {
        background: `linear-gradient(${style.backgroundGradient.direction}, ${style.backgroundGradient.startColor}, ${style.backgroundGradient.endColor})`
      };
    }
    return { backgroundColor: style.backgroundColor };
  };

  const handleExternalDrop = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    e.stopPropagation();
    setDropIndex(null);
    
    try {
      const data = e.dataTransfer.getData('application/json');
      if (data && onAddElementAtIndex) {
        const element = JSON.parse(data);
        const newElement: any = {
          type: element.type,
          label: element.type === 'heading' ? element.content : element.label,
          required: false,
        };
        if (element.placeholder) newElement.placeholder = element.placeholder;
        if (element.options) newElement.options = element.options;
        if (element.content && element.type !== 'heading') newElement.content = element.content;
        
        onAddElementAtIndex(newElement, index);
      }
    } catch (error) {
      console.error('Drop error:', error);
    }
  };

  return (
    <div 
      className="max-w-4xl mx-auto p-8 rounded-2xl cursor-default"
      onClick={(e) => {
        e.stopPropagation();
        // Deselect when clicking on the form background (not on elements)
        if (e.target === e.currentTarget) {
          onSelectElement(null);
        }
      }}
      style={{
        ...getBackgroundStyle(),
        fontFamily: style.fontFamily,
        borderWidth: style.borderWidth,
        borderColor: style.borderColor,
        borderStyle: style.borderStyle,
        borderRadius: style.borderRadius,
        boxShadow: style.boxShadow,
        color: style.textColor,
      }}
    >
      <DndContext 
        collisionDetection={closestCenter}
        onDragStart={(event) => {
          const element = elements.find(e => e.id === event.active.id);
          setDraggedElement(element);
        }}
        onDragEnd={handleDragEnd}
      >
        <SortableContext items={elements} strategy={verticalListSortingStrategy}>
          <div className="space-y-6">
            {/* Drop zone at the start */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setDropIndex(0);
              }}
              onDragLeave={() => setDropIndex(null)}
              onDrop={(e) => handleExternalDrop(e, 0)}
              className={`h-2 -mb-4 transition-all ${
                dropIndex === 0 ? 'h-12 bg-blue-100 border-2 border-dashed border-blue-500 rounded-lg mb-2' : ''
              }`}
            />
            
            {elements.map((element, index) => (
              <div key={element.id}>
                <EditableElement
                  element={element}
                  style={style}
                  onUpdate={onUpdateElement}
                  onRemove={onRemoveElement}
                  onDuplicate={onDuplicateElement}
                  onSelect={onSelectElement}
                  isSelected={selectedElement?.id === element.id}
                />
                {/* Drop zone after each element */}
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setDropIndex(index + 1);
                  }}
                  onDragLeave={() => setDropIndex(null)}
                  onDrop={(e) => handleExternalDrop(e, index + 1)}
                  className={`h-2 -my-2 transition-all ${
                    dropIndex === index + 1 ? 'h-12 bg-blue-100 border-2 border-dashed border-blue-500 rounded-lg my-2' : ''
                  }`}
                />
              </div>
            ))}
          </div>
        </SortableContext>
        <DragOverlay>
          {draggedElement ? (
            <div className="bg-white border-2 border-blue-500 rounded-xl p-4 shadow-2xl opacity-90">
              <p className="font-medium">{draggedElement.label}</p>
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>

      {/* Submit Button Preview */}
      {elements.length > 0 && (
        <button
          className="w-full mt-8 px-6 py-3 rounded-lg font-medium text-white transition-all"
          style={{
            backgroundColor: style.buttonColor,
            borderRadius: style.borderRadius,
          }}
          disabled
        >
          Submit
        </button>
      )}
    </div>
  );
};
