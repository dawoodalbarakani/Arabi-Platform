'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Lock, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { useApp } from '@/components/providers/app-providers';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { SessionUser } from '@/lib/acl/types';

export function AuthGate({ children }: { children: React.ReactNode }) {
  const { user, authLoading, setSession, locale } = useApp();
  const router = useRouter();
  const [needsSetup, setNeedsSetup] = useState<boolean | null>(null);
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user) return;
    fetch('/api/v1/auth/status')
      .then((r) => r.json())
      .then((d: { needsSetup: boolean }) => setNeedsSetup(d.needsSetup))
      .catch(() => setNeedsSetup(false));
  }, [user]);

  if (authLoading || (!user && needsSetup === null)) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center text-sm text-muted-foreground">
        {locale === 'ar' ? 'جارٍ التحقق من الجلسة...' : 'Checking session...'}
      </div>
    );
  }

  if (user) {
    return <>{children}</>;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const url = needsSetup ? '/api/v1/auth/setup' : '/api/v1/auth/login';
      const body = needsSetup
        ? { email, displayName, password }
        : { email, password };
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(body),
      });
      const data = (await res.json()) as {
        user?: SessionUser;
        token?: string;
        error?: string;
      };
      if (!res.ok || !data.user) {
        toast.error(
          data.error ?? (locale === 'ar' ? 'فشل تسجيل الدخول.' : 'Sign in failed.')
        );
        return;
      }
      setSession(data.user, data.token ?? null);
      router.refresh();
      toast.success(
        needsSetup
          ? locale === 'ar'
            ? 'تم إنشاء حساب المدير الأعلى وتسجيل الدخول بنجاح.'
            : 'Super admin account created and signed in.'
          : locale === 'ar'
            ? 'مرحباً بك في لوحة التحرير.'
            : 'Signed in to editorial workbench.'
      );
    } catch {
      toast.error(
        locale === 'ar' ? 'تعذّر الاتصال بالخادم.' : 'Could not reach the server.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <Card>
        <CardHeader className="space-y-2">
          <div className="flex items-center gap-2 text-primary">
            {needsSetup ? <ShieldCheck className="h-5 w-5" /> : <Lock className="h-5 w-5" />}
            <span className="text-xs font-semibold">
              {needsSetup
                ? locale === 'ar' ? 'التهيئة الأولى لحساب المدير' : 'Initial Admin Setup'
                : locale === 'ar' ? 'تسجيل دخول فريق التحرير' : 'Editorial Sign In'}
            </span>
          </div>
          <CardTitle className="font-arabic-display text-2xl">
            {needsSetup
              ? locale === 'ar' ? 'إعداد حساب مدير النظام الأعلى' : 'Claim Super Admin Account'
              : locale === 'ar' ? 'لوحة التحرير والحوكمة' : 'Editorial Governance Console'}
          </CardTitle>
          <CardDescription>
            {needsSetup
              ? locale === 'ar'
                ? 'لم يُنشأ بعد أي حساب مدير في قاعدة البيانات. اختر بياناتك لإنشاء حساب المدير الأعلى (يُغلق هذا النموذج تلقائياً بعد الإنشاء).'
                : 'No administrator account exists yet. Create the initial super admin account (this form locks automatically once claimed).'
              : locale === 'ar'
              ? 'أدخل بيانات حسابك التحريري للوصول إلى محرر المداخل والمراجعة والاستيراد.'
              : 'Enter your editorial credentials to edit entries, review workflow transitions, and manage imports.'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {needsSetup && (
              <div className="space-y-1.5">
                <Label htmlFor="acl-name">
                  {locale === 'ar' ? 'الاسم الكامل' : 'Display Name'}
                </Label>
                <Input
                  id="acl-name"
                  required
                  minLength={2}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder={locale === 'ar' ? 'مثال: د. أحمد المحرر' : 'e.g. Dr. Ahmad'}
                />
              </div>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="acl-email">
                {locale === 'ar' ? 'البريد الإلكتروني' : 'Email Address'}
              </Label>
              <Input
                id="acl-email"
                type="email"
                required
                dir="ltr"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="editor@lexicon.org"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="acl-password">
                {locale === 'ar' ? 'كلمة المرور' : 'Password'}
              </Label>
              <Input
                id="acl-password"
                type="password"
                required
                dir="ltr"
                minLength={needsSetup ? 8 : 1}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={needsSetup ? '•••••••• (8+ chars)' : '••••••••'}
              />
            </div>
            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting
                ? locale === 'ar' ? 'جارٍ المعالجة...' : 'Processing...'
                : needsSetup
                ? locale === 'ar' ? 'إنشاء حساب المدير والدخول' : 'Create Admin & Sign In'
                : locale === 'ar' ? 'تسجيل الدخول' : 'Sign In'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
