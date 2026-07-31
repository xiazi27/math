// 顶部导航栏

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Search, User, LogOut, Bell, Menu, Languages } from 'lucide-react';
import { Button } from '../ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu';
import { Input } from '../ui/input';
import { ThemeToggle } from '../ThemeToggle';
import { Avatar, AvatarFallback } from '../ui/avatar';
import { Badge } from '../ui/badge';
import type { User as UserType } from '../../lib/types';
import { switchLang, getCurrentLang } from '../../../i18n/index';

interface NavbarProps {
  user: UserType | null;
  theme: 'light' | 'dark';
  onThemeToggle: () => void;
  onRoleSwitch: (role: 'student' | 'teacher' | 'admin') => void;
  onLogout: () => void;
  onSearch?: (query: string) => void;
  onNavigateToProfile?: () => void;
  onNavigateToNotifications?: () => void;
  onToggleMobileMenu?: () => void;
  unreadNotificationCount?: number;
}

export function Navbar({
  user,
  theme,
  onThemeToggle,
  onRoleSwitch,
  onLogout,
  onSearch,
  onNavigateToProfile,
  onNavigateToNotifications,
  onToggleMobileMenu,
  unreadNotificationCount = 0,
}: NavbarProps) {
  const { t } = useTranslation();
  const [lang, setLang] = useState<'zh' | 'en'>(getCurrentLang());

  const roleLabels = {
    student: t('auth.student'),
    teacher: t('auth.teacher'),
    admin: t('auth.admin'),
  };
  const roleLabelsEn = {
    student: 'Student',
    teacher: 'Teacher',
    admin: 'Admin',
  };

  const handleLangSwitch = (newLang: 'zh' | 'en') => {
    setLang(newLang);
    switchLang(newLang);
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-16 items-center justify-between px-4">
        <div className="flex items-center gap-2 md:gap-4">
          {onToggleMobileMenu && (
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={onToggleMobileMenu}
            >
              <Menu className="h-5 w-5" />
            </Button>
          )}
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 md:h-9 md:w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <span className="text-base md:text-lg">𝑓</span>
            </div>
            <span className="hidden sm:inline text-base md:text-xl">
              {lang === 'zh' ? '数学教育智能体平台' : 'Math Learning Platform'}
            </span>
            <span className="sm:hidden text-base">
              {lang === 'zh' ? '数学平台' : 'Math'}
            </span>
          </div>
        </div>

        <div className="hidden md:flex flex-1 items-center justify-center px-6">
          <div className="w-full max-w-md">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                placeholder={lang === 'zh' ? '搜索课程、笔记、问题...' : 'Search courses, notes, questions...'}
                className="pl-9"
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && onSearch) {
                    onSearch(e.currentTarget.value);
                  }
                }}
              />
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1 md:gap-3">
          <Button variant="ghost" size="icon" className="md:hidden" onClick={() => onSearch?.('')}>
            <Search className="h-5 w-5" />
          </Button>

          {/* Language Toggle */}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => handleLangSwitch(lang === 'zh' ? 'en' : 'zh')}
            title={lang === 'zh' ? 'Switch to English' : '切换到中文'}
          >
            <Languages className="h-5 w-5" />
            <span className="ml-1 text-xs font-bold hidden sm:inline">
              {lang === 'zh' ? 'EN' : '中'}
            </span>
          </Button>

          <ThemeToggle theme={theme} onToggle={onThemeToggle} />

          <Button variant="ghost" size="icon" className="relative hidden sm:flex" onClick={onNavigateToNotifications}>
            <Bell className="h-5 w-5" />
            <Badge
              variant="destructive"
              className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center p-0 text-xs"
            >
              {unreadNotificationCount}
            </Badge>
          </Button>

          {user && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="relative h-10 gap-2">
                  <Avatar className="h-8 w-8">
                    <AvatarFallback>
                      {user.username.charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="hidden md:flex flex-col items-start">
                    <span className="text-sm">{user.username}</span>
                    <span className="text-xs text-muted-foreground">
                      {lang === 'zh' ? roleLabels[user.role] : roleLabelsEn[user.role]}
                    </span>
                  </div>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>
                  {lang === 'zh' ? '我的账户' : 'My Account'}
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                {onNavigateToProfile && (
                  <DropdownMenuItem onClick={onNavigateToProfile}>
                    <User className="mr-2 h-4 w-4" />
                    {lang === 'zh' ? '个人主页' : 'Profile'}
                  </DropdownMenuItem>
                )}
                {onNavigateToNotifications && (
                  <DropdownMenuItem onClick={onNavigateToNotifications}>
                    <Bell className="mr-2 h-4 w-4" />
                    {lang === 'zh' ? '通知中心' : 'Notifications'}
                    {unreadNotificationCount > 0 && (
                      <Badge variant="destructive" className="ml-auto">
                        {unreadNotificationCount}
                      </Badge>
                    )}
                  </DropdownMenuItem>
                )}
                {(onNavigateToProfile || onNavigateToNotifications) && <DropdownMenuSeparator />}
                <DropdownMenuLabel className="text-xs text-muted-foreground">
                  {lang === 'zh' ? '切换角色（演示）' : 'Switch Role (Demo)'}
                </DropdownMenuLabel>
                <DropdownMenuItem onClick={() => onRoleSwitch('student')}>
                  <User className="mr-2 h-4 w-4" />
                  {lang === 'zh' ? '学生视图' : 'Student View'}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onRoleSwitch('teacher')}>
                  <User className="mr-2 h-4 w-4" />
                  {lang === 'zh' ? '教师视图' : 'Teacher View'}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onRoleSwitch('admin')}>
                  <User className="mr-2 h-4 w-4" />
                  {lang === 'zh' ? '管理员视图' : 'Admin View'}
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={onLogout}>
                  <LogOut className="mr-2 h-4 w-4" />
                  {lang === 'zh' ? t('auth.logout') : 'Logout'}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>
    </header>
  );
}
