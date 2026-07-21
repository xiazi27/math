// 消息中心页面

import { useState } from 'react';
import {
  Bell,
  Check,
  CheckCheck,
  Trash2,
  AlertCircle,
  BookOpen,
  Code,
  Trophy,
  MessageCircle,
  Settings,
  Puzzle,
  ClipboardCheck,
} from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card, CardContent } from '../components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { Badge } from '../components/ui/badge';
import { useTranslation } from 'react-i18next';
import type { Notification } from '../lib/types';

interface NotificationsProps {
  notifications: Notification[];
  onMarkAsRead: (id: string) => void;
  onMarkAllAsRead: () => void;
  onDelete: (id: string) => void;
  onNavigate: (path: string) => void;
}

export function Notifications({
  notifications,
  onMarkAsRead,
  onMarkAllAsRead,
  onDelete,
  onNavigate,
}: NotificationsProps) {
  const { t } = useTranslation();
  const [filter, setFilter] = useState<'all' | 'unread'>('all');

  // 过滤通知
  const filteredNotifications = filter === 'unread'
    ? notifications.filter((n) => !n.isRead)
    : notifications;

  // 统计未读数量
  const unreadCount = notifications.filter((n) => !n.isRead).length;

  // 获取通知图标
  const getNotificationIcon = (type: Notification['type']) => {
    const iconClass = 'h-5 w-5';
    switch (type) {
      case 'course':
        return <BookOpen className={iconClass} />;
      case 'exam':
        return <ClipboardCheck className={iconClass} />;
      case 'achievement':
        return <Trophy className={iconClass} />;
      case 'qa':
        return <MessageCircle className={iconClass} />;
      case 'codelab':
        return <Code className={iconClass} />;
      case 'proof':
        return <Puzzle className={iconClass} />;
      case 'system':
        return <Settings className={iconClass} />;
      default:
        return <Bell className={iconClass} />;
    }
  };

  // 获取通知优先级样式
  const getPriorityStyle = (priority: Notification['priority'], isRead: boolean) => {
    if (isRead) return 'bg-muted/50';

    switch (priority) {
      case 'high':
        return 'bg-red-50 dark:bg-red-950/20 border-red-200 dark:border-red-900';
      case 'normal':
        return 'bg-background border-border';
      case 'low':
        return 'bg-muted/30';
      default:
        return 'bg-background';
    }
  };

  // 获取类型标签
  const getTypeLabel = (type: Notification['type']) => {
    const labels: Record<string, string> = {
      system: t('notifications.system'),
      course: t('notifications.course'),
      qa: t('notifications.qa'),
      exam: t('notifications.exam'),
      achievement: t('notifications.achievement'),
      codelab: t('notifications.codeLab'),
      proof: t('notifications.proof'),
    };
    return labels[type] || t('notifications.notification');
  };

  // 格式化时间
  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 60) return t('notifications.minutesAgo', { minutes });
    if (hours < 24) return t('notifications.hoursAgo', { hours });
    if (days < 7) return t('notifications.daysAgo', { days });
    return date.toLocaleDateString('zh-CN');
  };

  const handleNotificationClick = (notification: Notification) => {
    if (!notification.isRead) {
      onMarkAsRead(notification.id);
    }
    if (notification.link) {
      onNavigate(notification.link);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl mb-2">{t('notifications.title')}</h1>
          <p className="text-muted-foreground">
            {unreadCount > 0 ? t('notifications.unreadCount', { count: unreadCount }) : t('notifications.allRead')}
          </p>
        </div>
        {unreadCount > 0 && (
          <Button onClick={onMarkAllAsRead} variant="outline">
            <CheckCheck className="mr-2 h-4 w-4" />
            {t('notifications.markAllRead')}
          </Button>
        )}
      </div>

      {/* Filter Tabs */}
      <Tabs value={filter} onValueChange={(v) => setFilter(v as 'all' | 'unread')}>
        <TabsList>
          <TabsTrigger value="all">
            {t('notifications.all')} ({notifications.length})
          </TabsTrigger>
          <TabsTrigger value="unread">
            {t('notifications.unread')} ({unreadCount})
          </TabsTrigger>
        </TabsList>

        <TabsContent value={filter} className="mt-6">
          {filteredNotifications.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-16">
                <Bell className="h-12 w-12 text-muted-foreground mb-4" />
                <p className="text-muted-foreground">
                  {filter === 'unread' ? t('notifications.noUnread') : t('notifications.noNotifications')}
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {filteredNotifications.map((notification) => (
                <Card
                  key={notification.id}
                  className={`transition-all cursor-pointer hover:shadow-md ${getPriorityStyle(
                    notification.priority,
                    notification.isRead
                  )}`}
                  onClick={() => handleNotificationClick(notification)}
                >
                  <CardContent className="p-4">
                    <div className="flex gap-4">
                      {/* Icon */}
                      <div
                        className={`flex-shrink-0 p-2 rounded-lg ${
                          notification.isRead
                            ? 'bg-muted'
                            : 'bg-primary/10 text-primary'
                        }`}
                      >
                        {getNotificationIcon(notification.type)}
                      </div>

                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2 mb-1">
                          <h3
                            className={`${
                              notification.isRead ? '' : 'font-medium'
                            }`}
                          >
                            {notification.title}
                          </h3>
                          {notification.priority === 'high' && !notification.isRead && (
                            <AlertCircle className="h-4 w-4 text-destructive flex-shrink-0" />
                          )}
                        </div>

                        <p
                          className={`text-sm ${
                            notification.isRead
                              ? 'text-muted-foreground'
                              : 'text-foreground'
                          } mb-2`}
                        >
                          {notification.content}
                        </p>

                        <div className="flex items-center justify-between gap-4">
                          <div className="flex items-center gap-2">
                            <Badge variant="outline" className="text-xs">
                              {getTypeLabel(notification.type)}
                            </Badge>
                            <span className="text-xs text-muted-foreground">
                              {formatTime(notification.createdAt)}
                            </span>
                          </div>

                          <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                            {!notification.isRead && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => onMarkAsRead(notification.id)}
                              >
                                <Check className="h-4 w-4" />
                              </Button>
                            )}
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => onDelete(notification.id)}
                              className="text-destructive hover:text-destructive"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
