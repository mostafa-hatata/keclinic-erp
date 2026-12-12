# دليل التشغيل (Operations runbook)

كل حاجة هنا بدون أسرار. كلمات السر والمفاتيح مكانها الـ Password manager و Coolify بس.

## ١. شكل السيستم

| الجزء | فين | إزاي بيتبني |
|---|---|---|
| الموقع `keclinic.online` و `www` | Coolify، تطبيق `web` | `Dockerfile` مع `APP=web` |
| لوحة العيادات `app.keclinic.online` | Coolify، تطبيق `platform` | `Dockerfile` مع `APP=platform` |
| لوحة الإدارة `admin.keclinic.online` | نفس تطبيق `platform` (دومين تاني) | الـ `proxy.ts` بيوجّه admin.* لصفحات `/admin` |
| قاعدة البيانات | Coolify، PostgreSQL 17 | باك أب يومي لـ Cloudflare R2 |

كل عيادة = `organization`. كل صف في الجداول عليه `organization_id`، وكل صفحة وكل action بتبدأ بـ `requireClinic()` اللي بيتأكد إن المستخدم عضو في العيادة قبل أي query.

## ٢. أول نشر على Coolify (مرة واحدة)

1. **GitHub**: في Coolify > Sources، اربط GitHub App على الريبو `keclinic-erp` بس.
2. **Postgres**: New Resource > Database > PostgreSQL 17. اسمها `keclinic-db`. متفتحش البورت للإنترنت (Public: off).
3. **platform**: New Resource > Application > الريبو > Build Pack = Dockerfile.
   - Build args: `APP=platform`
   - Domains: `https://app.keclinic.online,https://admin.keclinic.online`
   - Port: `3000`، Health check path: `/api/health`
   - Environment variables (من `.env.example`):
     - `DATABASE_URL` = الـ internal URL بتاع `keclinic-db`
     - `BETTER_AUTH_SECRET` = `openssl rand -base64 32`
     - `BETTER_AUTH_URL=https://app.keclinic.online`
     - `ADMIN_HOST=admin.keclinic.online`، `ADMIN_URL=https://admin.keclinic.online`
     - `COOKIE_DOMAIN=.keclinic.online`
     - `SUPER_ADMIN_EMAILS` = إيميلك (لازم تدخل بجوجل عشان لوحة الإدارة تفتح)
     - `GOOGLE_CLIENT_ID`، `GOOGLE_CLIENT_SECRET` (الخطوة ٣)
4. **web**: نفس الكلام بـ `APP=web`، Domains: `https://keclinic.online,https://www.keclinic.online`، Health check path: `/robots.txt`.
5. **Cloudflare**: SSL/TLS mode = **Full (strict)** بعد ما Coolify يطلّع الشهادات. Always Use HTTPS = on.

الـ migrations بتشتغل لوحدها مع كل deploy قبل ما التطبيق يقوم (`docker/entrypoint.sh`)، وعليها advisory lock فآمنة لو فيه أكتر من نسخة.

## ٣. الدخول بجوجل

1. Google Cloud Console > مشروع جديد `KeClinic` > OAuth consent screen: External، اسم التطبيق KeClinic، الدومين `keclinic.online`.
2. Credentials > Create OAuth client ID > Web application:
   - Authorized JavaScript origins: `https://app.keclinic.online`، `https://admin.keclinic.online`
   - Authorized redirect URI: `https://app.keclinic.online/api/auth/callback/google`
3. حط الـ Client ID والـ Secret في Coolify (env بتاع platform) واعمل Redeploy.
4. للتجربة محلياً: ضيف كمان `http://localhost:3001/api/auth/callback/google`.

## ٤. الباك أب والاسترجاع

**الهدف**: لو السيرفر اتمسح بالكامل، نرجع خلال ساعة وبخسارة أقصاها ٢٤ ساعة (RPO 24h، RTO 1h).

1. Cloudflare > R2 > Create bucket `keclinic-backups` (location: Eastern Europe). فعّل Object lifecycle: امسح بعد ٣٥ يوم.
2. R2 > Manage API tokens > Create token بصلاحية Object Read & Write على الـ bucket ده بس.
3. Coolify > Settings > S3 Storages > Add: endpoint `https://<account-id>.r2.cloudflarestorage.com`، region `auto`، bucket `keclinic-backups`، والمفاتيح. اضغط Validate.
4. `keclinic-db` > Backups > Scheduled backup: cron `0 2 * * *` (٢ الصبح)، Save to S3 = on، احتفظ بـ 7 نسخ محلياً.
5. باك أب Coolify نفسه: انسخ `/data/coolify/source/.env` للـ password manager (فيه مفتاح التشفير بتاع Coolify).

**اختبار الاسترجاع (أول يوم في كل شهر)**:
1. نزّل آخر نسخة من R2.
2. Coolify > New PostgreSQL مؤقتة `restore-test` > Import backup > ارفع الملف.
3. اتأكد: `select count(*) from organization;` و `select max(created_at) from appointment;` منطقيين.
4. امسح `restore-test`. سجّل التاريخ في آخر الملف ده.

**لو حاجة وقعت**:
- التطبيق واقع: Coolify > Application > Deployments > Redeploy آخر نسخة شغالة (Rollback).
- قاعدة البيانات باظت: Restore من آخر backup في Coolify.
- السيرفر كله راح: VPS جديد بقالب Coolify > نفس الخطوات في القسم ٢ > Restore الداتابيز من R2 > غيّر الـ A records في Cloudflare للـ IP الجديد.

## ٥. الأمان (اللي متعمل فعلاً)

- Cloudflare proxy قدام كل الدومينات (DDoS، والـ IP الحقيقي مستخبي). Hostinger firewall: 22، 80، 443، 8000، 6001-6002 بس.
- كلمات السر hashed (scrypt)، الكوكيز Secure + HttpOnly + SameSite، وحماية CSRF من Better Auth.
- Rate limit: ٥ محاولات دخول في الدقيقة، ٣ تسجيلات في الدقيقة لكل IP.
- كل عيادة معزولة: كل query فيها `organization_id`، والـ actions بتتأكد من الدور (owner/admin/doctor/reception/accountant).
- لوحة الإدارة على دومين لوحدها، وبتفتح بس لإيميلات `SUPER_ADMIN_EMAILS` (المالك) واللي المالك بيضيفهم من صفحة «فريق الإدارة»، وكلهم لازم يدخلوا بجوجل. أي حد تاني بيشوف صفحة «المكان ده خاص».
- ربط حساب جوجل بحساب موجود بيحصل بس لو الإيميل متأكد، عشان محدش يسجل بإيميل حد تاني ويستناه.
- Security headers (HSTS، X-Frame-Options، nosniff) على كل الصفحات.
- `audit_log` بيسجل كل تعديل مهم (مين، إمتى، إيه).
- التطبيق بيشتغل كـ user مش root جوه الـ container.

**لسه**: SSH key وقفل الدخول بالباسورد، Monarx، تأكيد الإيميل (محتاج مزود إيميل زي Resend)، 2FA للأدمن، Cloudflare Access على `deploy.keclinic.online`.

## ٦. إضافة خدمة أو ميزة جديدة

1. **جدول جديد**: عدّل `packages/db/src/schema.ts` (لازم `organizationId`) ثم `pnpm db:generate` واعمل commit للـ migration.
2. **صلاحيات**: ضيف الـ resource في `apps/platform/src/lib/permissions.ts` وادّيه للأدوار.
3. **Feature flag**: ضيف المفتاح في `apps/platform/src/server/plans.ts` واقفل الصفحات بـ `requireFeature("key")`.
4. **الإطلاق التدريجي**: شغّل الميزة لعيادة أو اتنين من لوحة الإدارة، وبعدين ضيفها للباقة.
5. **تخصص جديد**: ضيفه في `packages/db/src/templates.ts`. العيادات الموجودة تقدر تضيفه من الإعدادات.
6. **الموقع**: كل ميزة بتنزل لازم تظهر على keclinic.online في نفس الـPR. الخطوات في [website-updates.md](website-updates.md).

## ٧. الترقيات

- كل تغيير على فرع، CI لازم يعدّي (typecheck، tests، build، migrations، Docker build)، بعدين merge لـ `main` > Coolify بيعمل deploy لوحده.
- الـ migrations لازم تكون **additive**: ضيف عمود/جدول الأول، انقل البيانات، وامسح القديم في release بعدها. كده الـ rollback آمن.
- تحديث Next/Better Auth/Drizzle: فرع لوحده، اقرأ الـ changelog، شغّل CI.
- Coolify: Settings > Auto update مقفول، حدّث يدوياً بعد الباك أب.

## ٨. الكبر (Scaling)

| العيادات | اللي نعمله | التكلفة التقريبية |
|---|---|---|
| لحد ~٤٠ | VPS واحد KVM 2 (2 vCPU، 8GB) | ~$15/شهر + R2 مجاناً |
| ٤٠-١٥٠ | KVM 4، وزوّد `max` بتاع connection pool | ~$25/شهر |
| +١٥٠ | الداتابيز على سيرفر لوحدها، ونسختين من platform ورا Coolify | ~$40-60/شهر |
| السعودية (لو لازم البيانات تفضل جوه) | نسخة منفصلة على سيرفر في السعودية بنفس الـ Docker images | حسب المزود |

التطبيق stateless (الجلسات في الداتابيز)، فزيادة النسخ مش محتاجة تغيير كود.

## سجل اختبارات الاسترجاع
| التاريخ | النسخة | النتيجة |
|---|---|---|
