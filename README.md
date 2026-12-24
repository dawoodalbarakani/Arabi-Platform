# المعجم العربي الشامل (ACL) — Arabic Comprehensive Lexicon

منصة معجمية عربية رقمية لإدارة المداخل والشواهد والعلاقات اللغوية وسير التحرير والتحكيم العلمي.

## بنية المستودع

يستخدم المستودع **pnpm workspaces**:

- `apps/web`: تطبيق Next.js، واجهات RTL/LTR، Route Handlers، ومكونات الويب.
- `packages/typescript-config`: إعدادات TypeScript المشتركة.
- `database`: مخططات SQL وترحيلات SQLite وPostgreSQL.
- `data`: ملفات SQLite الحالية وملفات WAL/SHM المرتبطة بها. لا تحذفها يدوياً.
- `schemas`: مخططات JSON الخاصة بعقود ACL.
- `docs`: التوثيق المعماري والتشغيلي وسجلات الوكيل.
- `design-system`: رموز التصميم ومراجع النظام البصري.

تُفصل حزم المجال تدريجياً بعد تحديد حدود الاعتماديات واختبارها؛ لا تُنقل طبقة قاعدة البيانات أو المصادقة إلى حزم مشتركة قبل هذه المراجعة.

## المتطلبات والبدء

- Node.js 22 أو أحدث.
- pnpm 10.6.5 (محدد في حقل `packageManager`).

من جذر المستودع:

```bash
corepack enable
pnpm install
pnpm dev
```

أوامر التحقق:

```bash
pnpm lint
pnpm typecheck
pnpm build
```

أنشئ `pnpm-lock.yaml` عبر `pnpm install` ثم أضفه إلى Git قبل تفعيل `--frozen-lockfile` في CI والإنتاج. ملف `bun.lock` محفوظ مؤقتاً ولا يستخدمه pnpm.

## قاعدة البيانات

تستخدم بيئة التطوير SQLite عبر `node:sqlite` وFTS5. المسار الافتراضي هو `data/acl.sqlite` من جذر المستودع، حتى بعد نقل التطبيق إلى `apps/web`. تبقى ملفات قاعدة البيانات وWAL/SHM في مكانها.

لإعداد PostgreSQL راجع `database/migrations/001_postgresql_schema.sql` و`docker-compose.yml`. لا تعتبر SQLite على نظام ملفات مؤقت مناسباً للنشر عديم الحالة.

## النشر

- Vercel: اضبط Root Directory على `apps/web`، وتحقق من تتبع ملفات `schemas` و`database`، واستخدم قاعدة بيانات دائمة مناسبة للإنتاج.
- Docker: ابنِ من جذر المستودع باستخدام `docker compose up --build`؛ يحفظ volume البيانات في `/workspace/data`.

## مبادئ العمل

- لا تغيّر عقود API أو نموذج ACL المعجمي دون قرار معماري واختبارات.
- لا تحذف قواعد البيانات أو ملفات WAL/SHM ولا تعِد كتابة تاريخ Git.
- افصل إعادة التنظيم البنيوي عن تغييرات السلوك والميزات.
- راجع `AGENTS.md` و`docs/agent/STATUS.md` و`docs/agent/NEXT.md` قبل متابعة العمل.
