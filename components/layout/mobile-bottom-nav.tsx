'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { FlaskConical, Home, Layers, Search, ShieldCheck } from 'lucide-react';
import { motion } from 'motion/react';
import { useApp } from '@/components/providers/app-providers';
import { cn } from '@/lib/utils';

export function MobileBottomNav() {
  const pathname = usePathname();
  const { locale, dir } = useApp();

  const items = [
    {
      href: '/',
      label: locale === 'ar' ? 'الرئيسية' : 'Home',
      icon: Home,
      isActive: pathname === '/',
    },
    {
      href: '/search',
      label: locale === 'ar' ? 'البحث' : 'Search',
      icon: Search,
      isActive: pathname.startsWith('/search') || pathname.startsWith('/entry'),
    },
    {
      href: '/roots',
      label: locale === 'ar' ? 'الجذور' : 'Roots',
      icon: Layers,
      isActive: pathname.startsWith('/roots') || pathname.startsWith('/root/'),
    },
    {
      href: '/research',
      label: locale === 'ar' ? 'الباحثون' : 'Research',
      icon: FlaskConical,
      isActive: pathname.startsWith('/research'),
    },
    {
      href: '/admin',
      label: locale === 'ar' ? 'التحرير' : 'Editorial',
      icon: ShieldCheck,
      isActive: pathname.startsWith('/admin'),
    },
  ];

  return (
    <nav
      dir={dir}
      aria-label={locale === 'ar' ? 'التنقل السريع' : 'Quick navigation'}
      className="md:hidden fixed inset-x-0 bottom-0 z-40 border-t border-border/80 bg-card/95 backdrop-blur-lg supports-[backdrop-filter]:bg-card/85 pb-safe"
    >
      <div className="grid grid-cols-5 h-16 px-1">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={item.isActive ? 'page' : undefined}
              className={cn(
                'relative flex min-h-[56px] flex-col items-center justify-center gap-1 rounded-xl select-none transition-all',
                'active:scale-95 active:bg-muted/60',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring',
                item.isActive
                  ? 'text-primary font-semibold'
                  : 'text-muted-foreground hover:text-foreground font-medium'
              )}
            >
              {item.isActive && (
                <motion.span
                  layoutId="acl-mobile-bottom-indicator"
                  transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                  aria-hidden="true"
                  className="absolute top-0 inset-x-3 h-[2.5px] rounded-full bg-primary"
                />
              )}
              <Icon
                aria-hidden="true"
                className={cn(
                  'h-5 w-5 transition-transform',
                  item.isActive && 'stroke-[2.25] scale-[1.06]'
                )}
              />
              <span className="text-[11px] leading-none truncate max-w-full px-0.5">
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
