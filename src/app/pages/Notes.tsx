// 笔记页面

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Search, StickyNote, Filter } from 'lucide-react';
import { Input } from '../components/ui/input';
import { Button } from '../components/ui/button';
import { NoteCard } from '../components/NoteCard';
import { EmptyState } from '../components/EmptyState';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';
import { Badge } from '../components/ui/badge';
import type { Note, Course } from '../lib/types';

interface NotesProps {
  notes: Note[];
  courses: Course[];
  onViewNote: (noteId: string) => void;
}

export function Notes({ notes, courses, onViewNote }: NotesProps) {
  const { t } = useTranslation();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCourse, setSelectedCourse] = useState<string>('all');
  const [selectedTag, setSelectedTag] = useState<string>('all');

  // 提取所有标签
  const allTags = Array.from(new Set(notes.flatMap((note) => note.tags)));

  // 筛选笔记
  const filteredNotes = notes.filter((note) => {
    const matchesSearch =
      note.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
      note.excerpt.toLowerCase().includes(searchQuery.toLowerCase()) ||
      note.tags.some((tag) => tag.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesCourse = selectedCourse === 'all' || note.courseId === selectedCourse;
    const matchesTag = selectedTag === 'all' || note.tags.includes(selectedTag);

    return matchesSearch && matchesCourse && matchesTag;
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl mb-2">{t('notes.title')}</h1>
        <p className="text-muted-foreground">{t('notes.manageDescription')}</p>
      </div>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            placeholder={t('notes.searchPlaceholder')}
            className="pl-9"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <Select value={selectedCourse} onValueChange={setSelectedCourse}>
            <SelectTrigger className="w-full sm:w-[180px]">
              <SelectValue placeholder={t('courses.selectCourse')} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t('courses.allCourses')}</SelectItem>
              {courses.map((course) => (
                <SelectItem key={course.id} value={course.id}>
                  {course.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={selectedTag} onValueChange={setSelectedTag}>
            <SelectTrigger className="w-full sm:w-[180px]">
              <SelectValue placeholder={t('notes.selectTag')} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t('notes.allTags')}</SelectItem>
              {allTags.map((tag) => (
                <SelectItem key={tag} value={tag}>
                  {tag}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {selectedTag !== 'all' || selectedCourse !== 'all' ? (
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">{t('common.filter')}:</span>
          {selectedCourse !== 'all' && (
            <Badge variant="secondary">
              {courses.find((c) => c.id === selectedCourse)?.title}
              <button
                className="ml-2"
                onClick={() => setSelectedCourse('all')}
              >
                ×
              </button>
            </Badge>
          )}
          {selectedTag !== 'all' && (
            <Badge variant="secondary">
              {selectedTag}
              <button
                className="ml-2"
                onClick={() => setSelectedTag('all')}
              >
                ×
              </button>
            </Badge>
          )}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setSelectedCourse('all');
              setSelectedTag('all');
              setSearchQuery('');
            }}
          >
            {t('common.clearFilter')}
          </Button>
        </div>
      ) : null}

      <div className="text-sm text-muted-foreground">
        {t('notes.foundCount', { count: filteredNotes.length })}
      </div>

      {filteredNotes.length === 0 ? (
        <EmptyState
          icon={StickyNote}
          title={t('notes.noNotes')}
          description={
            searchQuery || selectedCourse !== 'all' || selectedTag !== 'all'
              ? t('notes.noMatchHint')
              : t('notes.emptyHint')
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredNotes.map((note) => {
            const course = courses.find((c) => c.id === note.courseId);
            return (
              <NoteCard
                key={note.id}
                note={note}
                courseName={course?.title || t('courses.unknownCourse')}
                onClick={onViewNote}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
