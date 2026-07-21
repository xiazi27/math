// 笔记卡片组件

import { useTranslation } from 'react-i18next';
import { Calendar, Tag, BookOpen } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import type { Note } from '../lib/types';

interface NoteCardProps {
  note: Note;
  courseName: string;
  onClick: (noteId: string) => void;
}

export function NoteCard({ note, courseName, onClick }: NoteCardProps) {
  const { t } = useTranslation();

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  return (
    <Card
      className="cursor-pointer transition-all hover:shadow-md flex flex-col"
      onClick={() => onClick(note.id)}
    >
      <CardHeader className="pb-3">
        <CardTitle className="text-base line-clamp-2">{note.content}</CardTitle>
      </CardHeader>
      <CardContent className="flex-1 flex flex-col justify-between">
        <div className="rounded-md bg-muted p-3 mb-3">
          <p className="text-xs text-muted-foreground line-clamp-3">
            {note.excerpt}
          </p>
        </div>

        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {note.tags.map((tag) => (
              <Badge key={tag} variant="secondary" className="gap-1">
                <Tag className="h-3 w-3" />
                {tag}
              </Badge>
            ))}
          </div>

          <div className="flex items-center gap-4 text-xs text-muted-foreground">
            <div className="flex items-center gap-1">
              <BookOpen className="h-3 w-3" />
              <span>{courseName}</span>
            </div>
            <div className="flex items-center gap-1">
              <Calendar className="h-3 w-3" />
              <span>{formatDate(note.createdAt)}</span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
