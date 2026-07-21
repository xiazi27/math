// 课程列表页面

import { useTranslation } from 'react-i18next';
import { Search, Plus } from 'lucide-react';
import { useState } from 'react';
import { Input } from '../components/ui/input';
import { Button } from '../components/ui/button';
import { CourseCard } from '../components/CourseCard';
import { EmptyState } from '../components/EmptyState';
import type { Course, UserRole } from '../lib/types';
import { BookOpen } from 'lucide-react';

interface CoursesProps {
  courses: Course[];
  progressData: Array<{ courseId: string; progress: number }>;
  userRole: UserRole;
  onViewCourse: (courseId: string) => void;
  onContinueCourse: (courseId: string) => void;
  onCreateCourse?: () => void;
}

export function Courses({
  courses,
  progressData,
  userRole,
  onViewCourse,
  onContinueCourse,
  onCreateCourse,
}: CoursesProps) {
  const { t } = useTranslation();
  const [searchQuery, setSearchQuery] = useState('');

  const filteredCourses = courses.filter(
    (course) =>
      course.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      course.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      course.instructor.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl mb-2">{t('courses.title')}</h1>
          <p className="text-muted-foreground">{t('courses.browseMathCourses')}</p>
        </div>
        {(userRole === 'teacher' || userRole === 'admin') && (
          <Button onClick={onCreateCourse}>
            <Plus className="mr-2 h-4 w-4" />
            {t('courses.createCourse')}
          </Button>
        )}
      </div>

      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            placeholder={t('courses.searchCourses')}
            className="pl-9"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      {filteredCourses.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title={t('courses.noCoursesAvailable')}
          description={
            searchQuery
              ? t('courses.noMatchFound')
              : t('courses.noAvailableCourses')
          }
        />
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredCourses.map((course) => {
            const progress = progressData.find((p) => p.courseId === course.id)?.progress;
            return (
              <CourseCard
                key={course.id}
                course={course}
                progress={progress}
                onView={onViewCourse}
                onContinue={onContinueCourse}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
