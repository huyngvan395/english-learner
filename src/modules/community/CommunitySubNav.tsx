import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { Layers, MessageCircle, Newspaper, Swords, Timer } from 'lucide-react';

export const CommunitySubNav: React.FC = () => {
  const { pathname } = useLocation();

  const items = [
    {
      to: '/community',
      label: 'Bảng tin',
      icon: Newspaper,
      active: pathname === '/community',
    },
    {
      to: '/community/groups',
      label: 'Nhóm học',
      icon: Layers,
      active: pathname.startsWith('/community/groups'),
    },
    {
      to: '/community/rooms',
      label: 'Phòng học & Nói',
      icon: Timer,
      active: pathname.startsWith('/community/rooms'),
    },
    {
      to: '/community/battle',
      label: 'Đấu 1vs1',
      icon: Swords,
      active: pathname.startsWith('/community/battle') || pathname.startsWith('/vocab-battle'),
    },
    {
      to: '/messages',
      label: 'Tin nhắn',
      icon: MessageCircle,
      active: pathname.startsWith('/messages'),
    },
  ];

  return (
    <nav
      aria-label="Điều hướng Cộng đồng"
      className="flex items-center gap-1 overflow-x-auto no-scrollbar border-b border-zinc-200 dark:border-zinc-800 pb-0"
    >
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            className={`shrink-0 inline-flex items-center gap-1 sm:gap-1.5 border-b-2 px-2.5 sm:px-3.5 py-2.5 text-xs sm:text-sm font-semibold transition ${
              item.active
                ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                : 'border-transparent text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
            }`}
          >
            <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span>{item.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );
};
