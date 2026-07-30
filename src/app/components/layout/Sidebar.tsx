// 侧边导航栏

import { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  BookOpen,
  StickyNote,
  MessageCircleQuestion,
  Code,
  Settings,
  ChevronRight,
  FileText,
  ClipboardCheck,
  X,
  Puzzle,
  Users,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '../ui/utils';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '../ui/sheet';
import { Button } from '../ui/button';
import type { UserRole } from '../../lib/types';

interface SidebarProps {
  currentPath: string;
  userRole: UserRole;
  onNavigate: (path: string) => void;
  collapsed?: boolean;
  mobileOpen?: boolean;
  onMobileClose?: () => void;
}

interface NavItem {
  path: string;
  i18nKey: string;
  icon: React.ElementType;
  roles: UserRole[];
}

const navItems: NavItem[] = [
  {
    path: '/dashboard',
    i18nKey: 'nav.dashboard',
    icon: LayoutDashboard,
    roles: ['student', 'teacher', 'admin'],
  },
  {
    path: '/courses',
    i18nKey: 'nav.courses',
    icon: BookOpen,
    roles: ['student', 'teacher', 'admin'],
  },
  {
    path: '/exercises',
    i18nKey: 'nav.exercises',
    icon: FileText,
    roles: ['student', 'teacher'],
  },
  {
    path: '/exams',
    i18nKey: 'nav.exams',
    icon: ClipboardCheck,
    roles: ['student', 'teacher'],
  },
  {
    path: '/proof-worlds',
    i18nKey: 'nav.proofWorlds',
    icon: Puzzle,
    roles: ['student', 'teacher', 'admin'],
  },
  {
    path: '/notes',
    i18nKey: 'nav.notes',
    icon: StickyNote,
    roles: ['student', 'teacher'],
  },
  {
    path: '/qa',
    i18nKey: 'nav.qa',
    icon: MessageCircleQuestion,
    roles: ['student', 'teacher', 'admin'],
  },
  {
    path: '/code-labs',
    i18nKey: 'nav.codeLabs',
    icon: Code,
    roles: ['student', 'teacher'],
  },
  {
    path: '/classes',
    i18nKey: 'nav.classes',
    icon: Users,
    roles: ['teacher', 'admin'],
  },
  {
    path: '/admin',
    i18nKey: 'nav.admin',
    icon: Settings,
    roles: ['admin'],
  },
];

export function Sidebar({
  currentPath,
  userRole,
  onNavigate,
  collapsed,
  mobileOpen,
  onMobileClose
}: SidebarProps) {
  const { t } = useTranslation();
  const [isMobile, setIsMobile] = useState(false);
  const filteredItems = navItems.filter((item) => item.roles.includes(userRole));

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 1024);
    };

    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const handleNavigate = (path: string) => {
    onNavigate(path);
    if (isMobile && onMobileClose) {
      onMobileClose();
    }
  };

  const NavContent = () => (
    <nav className="flex h-full flex-col gap-1 p-3">
      {filteredItems.map((item) => {
        const Icon = item.icon;
        const isActive = currentPath === item.path || currentPath.startsWith(item.path + '/');

        return (
          <button
            key={item.path}
            onClick={() => handleNavigate(item.path)}
            className={cn(
              'flex items-center gap-3 rounded-lg px-3 py-2 transition-colors',
              'hover:bg-accent hover:text-accent-foreground',
              isActive && 'bg-accent text-accent-foreground'
            )}
          >
            <Icon className="h-5 w-5 shrink-0" />
            {!collapsed && (
              <>
                <span className="flex-1 text-left">{t(item.i18nKey)}</span>
                {isActive && <ChevronRight className="h-4 w-4" />}
              </>
            )}
          </button>
        );
      })}
    </nav>
  );

  // 移动端使用 Sheet
  if (isMobile) {
    return (
      <Sheet open={mobileOpen} onOpenChange={onMobileClose}>
        <SheetContent side="left" className="w-64 p-0">
          <SheetHeader className="border-b p-4">
            <SheetTitle>{t('nav.menu')}</SheetTitle>
            <SheetDescription>{t('nav.menuDesc')}</SheetDescription>
          </SheetHeader>
          <NavContent />
        </SheetContent>
      </Sheet>
    );
  }

  // 桌面端使用固定侧边栏
  return (
    <aside
      className={cn(
        'fixed left-0 top-16 h-[calc(100vh-4rem)] border-r bg-background transition-all',
        collapsed ? 'w-16' : 'w-64'
      )}
    >
      <NavContent />
    </aside>
  );
}
