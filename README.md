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
pnpm install --frozen-lockfile
pnpm dev
```

أوامر التحقق:

```bash
pnpm lint
pnpm typecheck
pnpm build
```

ملف `pnpm-lock.yaml` مُدار ومُلتزم به في المستودع؛ استخدم `--frozen-lockfile` لضمان تثبيت قابل لإعادة الإنتاج. ملف `bun.lock` محفوظ مؤقتاً للتوافق التاريخي ولا يستخدمه pnpm.

## قاعدة البيانات

يستخدم التطبيق حالياً SQLite حصراً عبر `node:sqlite` وFTS5. المسار الافتراضي هو `data/acl.sqlite` من جذر المستودع، حتى بعد نقل التطبيق إلى `apps/web`. تبقى ملفات قاعدة البيانات وWAL/SHM في مكانها، ويحفظ Docker بيانات التطبيق في volume دائم عند `/workspace/data`.

مخطط PostgreSQL في `database/migrations/001_postgresql_schema.sql` مسودة تصميمية فقط، وليس محرك قاعدة بيانات إنتاجياً للتطبيق. لا يوجد حالياً PostgreSQL repository/driver؛ متغيرا `ACL_DB_DRIVER` و`ACL_DATABASE_URL` غير مدعومين. تشغيل خدمة PostgreSQL في Compose لا يربط تطبيق الويب بها.

ملف Compose يوفّر profile باسم `postgresql` لتشغيل خدمة PostgreSQL منفصلة واختبار تهيئة المخطط والجاهزية فقط:

```bash
POSTGRES_PASSWORD='use-a-local-test-secret' docker compose --profile postgresql up -d postgres
```

لا تشغّل هذا على قاعدة بيانات إنتاجية، ولا تعتبره دليلاً على توافق التطبيق مع PostgreSQL. راجع [تقرير جاهزية PostgreSQL](docs/architecture/postgresql-readiness.md) قبل أي محاولة ترحيل.

## النشر

- Vercel: اضبط Root Directory على `apps/web`، وتحقق من تتبع ملفات `schemas` و`database`، واستخدم قاعدة بيانات دائمة مناسبة للإنتاج. لم يُتحقق بعد من إعداد مشروع Vercel الفعلي.
- Docker: ابنِ من جذر المستودع باستخدام `docker compose up --build`؛ يحفظ volume البيانات في `/workspace/data`. يتحقق CI من بناء الصورة وتشغيل الحاوية وفحص الصحة واستمرارية SQLite بعد إعادة إنشاء الحاوية.

## مبادئ العمل

- لا تغيّر عقود API أو نموذج ACL المعجمي دون قرار معماري واختبارات.
- لا تحذف قواعد البيانات أو ملفات WAL/SHM ولا تعِد كتابة تاريخ Git.
- افصل إعادة التنظيم البنيوي عن تغييرات السلوك والميزات.
- راجع `AGENTS.md` و`docs/agent/STATUS.md` و`docs/agent/NEXT.md` قبل متابعة العمل.
