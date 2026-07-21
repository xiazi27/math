// 习题选择对话框组件

import { useState } from 'react';
import { Search } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../ui/dialog';
import { Input } from '../ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { ScrollArea } from '../ui/scroll-area';
import { Badge } from '../ui/badge';
import { filterExercises, getTypeLabel, getDifficultyLabel } from '../../lib/exam-utils';
import type { Exercise } from '../../lib/types';

interface ExerciseSelectorProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  exercises: Exercise[];
  excludeIds?: string[];
  onSelect: (exercise: Exercise) => void;
}

export function ExerciseSelector({
  open,
  onOpenChange,
  exercises,
  excludeIds = [],
  onSelect,
}: ExerciseSelectorProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterDifficulty, setFilterDifficulty] = useState<string>('all');
  const [filterType, setFilterType] = useState<string>('all');

  const filteredExercises = filterExercises(exercises, {
    searchTerm,
    difficulty: filterDifficulty,
    type: filterType,
    excludeIds,
  });

  const handleSelect = (exercise: Exercise) => {
    onSelect(exercise);
    setSearchTerm('');
    setFilterDifficulty('all');
    setFilterType('all');
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[80vh]">
        <DialogHeader>
          <DialogTitle>从习题库选择</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          {/* 搜索和过滤 */}
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="搜索题目..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-8"
              />
            </div>
            <Select value={filterDifficulty} onValueChange={setFilterDifficulty}>
              <SelectTrigger className="w-32">
                <SelectValue placeholder="难度" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">全部难度</SelectItem>
                <SelectItem value="easy">简单</SelectItem>
                <SelectItem value="medium">中等</SelectItem>
                <SelectItem value="hard">困难</SelectItem>
              </SelectContent>
            </Select>
            <Select value={filterType} onValueChange={setFilterType}>
              <SelectTrigger className="w-32">
                <SelectValue placeholder="类型" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">全部类型</SelectItem>
                <SelectItem value="choice">选择题</SelectItem>
                <SelectItem value="fill">填空题</SelectItem>
                <SelectItem value="proof">证明题</SelectItem>
                <SelectItem value="code">编程题</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* 习题列表 */}
          <ScrollArea className="h-[400px]">
            <div className="space-y-2 pr-4">
              {filteredExercises.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  没有找到符合条件的习题
                </div>
              ) : (
                filteredExercises.map((ex) => (
                  <div
                    key={ex.id}
                    className="p-3 rounded-lg border hover:bg-accent cursor-pointer transition-colors"
                    onClick={() => handleSelect(ex)}
                  >
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="text-sm truncate">{ex.title}</div>
                      <div className="flex gap-1 shrink-0">
                        <Badge variant="outline" className="text-xs">
                          {getTypeLabel(ex.type)}
                        </Badge>
                        <Badge variant="secondary" className="text-xs">
                          {getDifficultyLabel(ex.difficulty)}
                        </Badge>
                      </div>
                    </div>
                    <div className="text-xs text-muted-foreground line-clamp-2">
                      {ex.content}
                    </div>
                  </div>
                ))
              )}
            </div>
          </ScrollArea>
        </div>
      </DialogContent>
    </Dialog>
  );
}
