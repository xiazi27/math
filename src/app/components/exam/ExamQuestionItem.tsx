// 试卷题目项组件 - 用于编辑器和答题页面

import { GripVertical, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Label } from '../ui/label';
import { Input } from '../ui/input';
import { getTypeLabel, getDifficultyLabel } from '../../lib/exam-utils';
import type { Exercise } from '../../lib/types';

interface ExamQuestionItemProps {
  exercise: Exercise;
  order: number;
  points: number;
  isFirst?: boolean;
  isLast?: boolean;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  onRemove?: () => void;
  onPointsChange?: (points: number) => void;
  editable?: boolean;
}

export function ExamQuestionItem({
  exercise,
  order,
  points,
  isFirst = false,
  isLast = false,
  onMoveUp,
  onMoveDown,
  onRemove,
  onPointsChange,
  editable = true,
}: ExamQuestionItemProps) {
  const { t } = useTranslation();
  return (
    <div className="p-4 rounded-lg border bg-card">
      <div className="flex items-start gap-3">
        {editable && (
          <div className="flex flex-col gap-1 pt-1">
            <Button
              variant="ghost"
              size="sm"
              className="h-6 w-6 p-0"
              onClick={onMoveUp}
              disabled={isFirst}
            >
              ↑
            </Button>
            <GripVertical className="h-4 w-4 text-muted-foreground" />
            <Button
              variant="ghost"
              size="sm"
              className="h-6 w-6 p-0"
              onClick={onMoveDown}
              disabled={isLast}
            >
              ↓
            </Button>
          </div>
        )}
        
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2 mb-2">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-sm">第 {order} 题</span>
                <Badge variant="outline" className="text-xs">
                  {getTypeLabel(exercise.type)}
                </Badge>
                <Badge variant="secondary" className="text-xs">
                  {getDifficultyLabel(exercise.difficulty)}
                </Badge>
              </div>
              <div className="text-sm mb-1">{exercise.title}</div>
              <div className="text-xs text-muted-foreground line-clamp-2">
                {exercise.content}
              </div>
            </div>
            {editable && onRemove && (
              <Button
                variant="ghost"
                size="sm"
                onClick={onRemove}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            )}
          </div>
          
          {editable && onPointsChange && (
            <div className="flex items-center gap-2 mt-3">
              <Label htmlFor={`points-${exercise.id}`} className="text-sm">
                分值：
              </Label>
              <Input
                id={`points-${exercise.id}`}
                type="number"
                value={points}
                onChange={(e) => onPointsChange(parseInt(e.target.value) || 0)}
                className="w-20"
                min={0}
              />
            </div>
          )}
          
          {!editable && (
            <div className="text-sm text-muted-foreground mt-2">
              分值：{points} 分
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
