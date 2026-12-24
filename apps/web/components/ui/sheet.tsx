'use client';

import * as React from 'react';
import * as SheetPrimitive from '@radix-ui/react-dialog';
import { cva, type VariantProps } from 'class-variance-authority';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

const Sheet = SheetPrimitive.Root;
const SheetTrigger = SheetPrimitive.Trigger;
const SheetClose = SheetPrimitive.Close;
const SheetPortal = SheetPrimitive.Portal;

const SheetOverlay = React.forwardRef<
  React.ElementRef<typeof SheetPrimitive.Overlay>,
  React.ComponentPropsWithoutRef<typeof SheetPrimitive.Overlay>
>(({ className, ...props }, ref) => (
  <SheetPrimitive.Overlay
    ref={ref}
    className={cn(
      'acl-overlay fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px]',
      className
    )}
    {...props}
  />
));
SheetOverlay.displayName = SheetPrimitive.Overlay.displayName;

const sheetVariants = cva(
  'fixed z-50 flex flex-col gap-4 bg-card text-card-foreground shadow-xl border-border focus:outline-none',
  {
    variants: {
      side: {
        top: 'inset-x-0 top-0 border-b p-5',
        bottom:
          'acl-sheet-bottom inset-x-0 bottom-0 max-h-[88dvh] rounded-t-2xl border-t p-5 pb-safe',
        left: 'acl-sheet-left inset-y-0 left-0 h-full w-[min(86vw,22rem)] border-e p-5',
        right: 'acl-sheet-right inset-y-0 right-0 h-full w-[min(86vw,22rem)] border-s p-5',
      },
    },
    defaultVariants: {
      side: 'right',
    },
  }
);

interface SheetContentProps
  extends React.ComponentPropsWithoutRef<typeof SheetPrimitive.Content>,
    VariantProps<typeof sheetVariants> {
  closeLabel?: string;
}

const SheetContent = React.forwardRef<
  React.ElementRef<typeof SheetPrimitive.Content>,
  SheetContentProps
>(({ side = 'right', closeLabel, className, children, style, ...props }, ref) => {
  const closeRef = React.useRef<HTMLButtonElement | null>(null);
  const contentRef = React.useRef<HTMLDivElement | null>(null);
  const dragStartRef = React.useRef<{ x: number; y: number; time: number; locked: 'x' | 'y' | null } | null>(null);
  const [dragOffset, setDragOffset] = React.useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = React.useState(false);

  const setRefs = React.useCallback(
    (node: HTMLDivElement | null) => {
      contentRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    },
    [ref]
  );

  const isScrollableAtTop = (target: EventTarget | null) => {
    let el = target instanceof HTMLElement ? target : null;
    while (el && el !== contentRef.current) {
      if (el.scrollHeight > el.clientHeight + 2 && el.scrollTop > 0) {
        return false;
      }
      el = el.parentElement;
    }
    return true;
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    const touch = e.touches[0];
    if (!touch) return;
    if (side === 'bottom' && !isScrollableAtTop(e.target)) {
      dragStartRef.current = null;
      return;
    }
    dragStartRef.current = { x: touch.clientX, y: touch.clientY, time: Date.now(), locked: null };
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    const start = dragStartRef.current;
    const touch = e.touches[0];
    if (!start || !touch) return;

    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;

    if (!start.locked) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      if (side === 'bottom') {
        start.locked = Math.abs(dy) > Math.abs(dx) && dy > 0 ? 'y' : 'x';
        if (start.locked !== 'y') {
          dragStartRef.current = null;
          return;
        }
      } else {
        start.locked = Math.abs(dx) > Math.abs(dy) * 1.15 ? 'x' : 'y';
        if (start.locked !== 'x') {
          dragStartRef.current = null;
          return;
        }
      }
    }

    if (side === 'bottom' && start.locked === 'y') {
      if (dy > 0) {
        setIsDragging(true);
        setDragOffset({ x: 0, y: dy });
      }
    } else if (side === 'right' && start.locked === 'x' && dx > 0) {
      setIsDragging(true);
      setDragOffset({ x: dx, y: 0 });
    } else if (side === 'left' && start.locked === 'x' && dx < 0) {
      setIsDragging(true);
      setDragOffset({ x: dx, y: 0 });
    }
  };

  const handleTouchEnd = () => {
    const start = dragStartRef.current;
    if (start && isDragging) {
      const elapsed = Math.max(1, Date.now() - start.time);
      const distance = side === 'bottom' ? dragOffset.y : Math.abs(dragOffset.x);
      const velocity = distance / elapsed;
      if (distance > 78 || (distance > 42 && velocity > 0.45)) {
        closeRef.current?.click();
      }
    }
    dragStartRef.current = null;
    setIsDragging(false);
    setDragOffset({ x: 0, y: 0 });
  };

  const dragStyle: React.CSSProperties | undefined = isDragging
    ? {
        ...style,
        transform:
          side === 'bottom'
            ? `translate3d(0, ${dragOffset.y}px, 0)`
            : `translate3d(${dragOffset.x}px, 0, 0)`,
        transition: 'none',
      }
    : {
        ...style,
        transition: 'transform 220ms cubic-bezier(0.16, 1, 0.3, 1)',
      };

  return (
    <SheetPortal>
      <SheetOverlay />
      <SheetPrimitive.Content
        ref={setRefs}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchEnd}
        style={dragStyle}
        className={cn(sheetVariants({ side }), className)}
        {...props}
      >
        {side === 'bottom' && (
          <div
            aria-hidden="true"
            className="mx-auto -mt-2 mb-1 flex h-6 w-16 shrink-0 items-center justify-center cursor-grab active:cursor-grabbing touch-none"
          >
            <span className="h-1.5 w-10 rounded-full bg-border" />
          </div>
        )}
        {children}
        <SheetPrimitive.Close
          ref={closeRef}
          aria-label={closeLabel ?? 'إغلاق / Close'}
          className="absolute end-3 top-3 inline-flex h-11 w-11 sm:h-9 sm:w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <X className="h-4 w-4" />
        </SheetPrimitive.Close>
      </SheetPrimitive.Content>
    </SheetPortal>
  );
});
SheetContent.displayName = SheetPrimitive.Content.displayName;

const SheetHeader = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn('flex flex-col space-y-1.5 text-start pe-10 sm:pe-8', className)} {...props} />
);
SheetHeader.displayName = 'SheetHeader';

const SheetFooter = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn('mt-auto flex flex-col-reverse gap-2 sm:flex-row sm:justify-end pt-3 border-t border-border', className)}
    {...props}
  />
);
SheetFooter.displayName = 'SheetFooter';

const SheetTitle = React.forwardRef<
  React.ElementRef<typeof SheetPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof SheetPrimitive.Title>
>(({ className, ...props }, ref) => (
  <SheetPrimitive.Title
    ref={ref}
    className={cn('text-lg font-semibold leading-snug text-foreground', className)}
    {...props}
  />
));
SheetTitle.displayName = SheetPrimitive.Title.displayName;

const SheetDescription = React.forwardRef<
  React.ElementRef<typeof SheetPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof SheetPrimitive.Description>
>(({ className, ...props }, ref) => (
  <SheetPrimitive.Description
    ref={ref}
    className={cn('text-xs text-muted-foreground', className)}
    {...props}
  />
));
SheetDescription.displayName = SheetPrimitive.Description.displayName;

export {
  Sheet,
  SheetPortal,
  SheetOverlay,
  SheetTrigger,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetFooter,
  SheetTitle,
  SheetDescription,
};
