// 班级管理页面 - 班级列表

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Plus, Users, BookOpen, Calendar, Search } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Badge } from '../components/ui/badge';
import { EmptyState } from '../components/EmptyState';
import type { Class, UserRole } from '../lib/types';

interface ClassManagementProps {
  classes: Class[];
  userRole: UserRole;
  userId: string;
  onViewClass: (classId: string) => void;
  onCreateClass?: () => void;
}

export function ClassManagement({
  classes,
  userRole,
  userId,
  onViewClass,
  onCreateClass,
}: ClassManagementProps) {
  const { t } = useTranslation();
  const [searchQuery, setSearchQuery] = useState('');

  // 过滤班级列表
  const filteredClasses = classes.filter((cls) => {
    const query = searchQuery.toLowerCase();
    return (
      cls.name.toLowerCase().includes(query) ||
      cls.description.toLowerCase().includes(query) ||
      cls.courseName?.toLowerCase().includes(query) ||
      cls.semester.toLowerCase().includes(query)
    );
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl mb-2">{t('classes.title')}</h1>
          <p className="text-muted-foreground">
            {t('classes.manageDescription')}
          </p>
        </div>
        {(userRole === 'teacher' || userRole === 'admin') && onCreateClass && (
          <Button onClick={onCreateClass} className="self-start w-full sm:w-auto">
            <Plus className="mr-2 h-4 w-4" />
            {t('classes.createClass')}
          </Button>
        )}
      </div>

      {/* 搜索栏 */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          placeholder={t('classes.searchPlaceholder')}
          className="pl-9"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      {/* 班级列表 */}
      {filteredClasses.length === 0 ? (
        <EmptyState
          icon={Users}
          title={searchQuery ? t('classes.noMatch') : t('classes.noClasses')}
          description={searchQuery ? t('classes.tryOtherKeywords') : t('classes.createFirstHint')}
        />
      ) : (
        <div className="grid gap-4 sm:gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
          {filteredClasses.map((cls) => (
            <Card
              key={cls.id}
              className="cursor-pointer hover:shadow-md transition-all"
              onClick={() => onViewClass(cls.id)}
            >
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2">
                  <CardTitle className="text-lg line-clamp-1">{cls.name}</CardTitle>
                  <Badge variant="secondary" className="shrink-0">{cls.semester}</Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-muted-foreground line-clamp-2">
                  {cls.description}
                </p>

                <div className="space-y-2">
                  {cls.courseName && (
                    <div className="flex items-center gap-2 text-sm">
                      <BookOpen className="h-4 w-4 text-muted-foreground shrink-0" />
                      <span className="text-muted-foreground truncate">{cls.courseName}</span>
                    </div>
                  )}

                  <div className="flex items-center gap-2 text-sm">
                    <Users className="h-4 w-4 text-muted-foreground shrink-0" />
                    <span className="text-muted-foreground">
                      {t('classes.studentCount', { count: cls.studentCount })}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 text-sm">
                    <Calendar className="h-4 w-4 text-muted-foreground shrink-0" />
                    <span className="text-muted-foreground">
                      {t('classes.createdAt')} {new Date(cls.createdAt).toLocaleDateString('zh-CN')}
                    </span>
                  </div>
                </div>

                {cls.teacherName && (
                  <div className="pt-2 border-t">
                    <p className="text-sm text-muted-foreground truncate">
                      {t('classes.teacherLabel')}{cls.teacherName}
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
