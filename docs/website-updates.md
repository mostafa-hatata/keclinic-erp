# تحديث الموقع مع كل ميزة جديدة (keclinic.online)

القاعدة: **أي ميزة بتنزل في المنصة تظهر على الموقع في نفس الـPR.** ولو لسه مش شغالة، تتحط في `soon` في الداتا بس، والموقع **مش بيعرضها خالص** (مفيش "قريباً" ولا "بيتبني" على الموقع اللايف). ومفيش كلمة "مجاناً": الموقع بيعرض الأسعار الحقيقية من `content/pricing.ts`. منكتبش على الموقع حاجة مش شغالة النهارده.

الموقع في `apps/web`. عربي على `/` وإنجليزي على `/en`، وكل صفحة ليها النسختين.

## ١. الميزة نفسها (إلزامي)

`apps/web/src/content/features.ts` فيه كل الموديولات بالترتيب اللي بيظهر في صفحة `/features` وفي شبكة "كل اللي في كي كلينك" في الصفحة الرئيسية.

- ميزة جديدة خالص: ضيف عنصر جديد بـ `id` و `status` و `since` والنسختين `ar` و `en` (eyebrow, title, body, bullets, soon). وحط `isNew: true` عشان تاخد شارة "جديد".
- ضيف أيقونة ليها في `apps/web/src/components/site/feature-icons.ts` (الـtypecheck بيفشل لو نسيتها).
- ضيف صفحتها في `apps/web/src/content/feature-pages.ts`: المجموعة اللي تظهر تحتها في منيو "المميزات" (`frontdesk`, `clinical`, `money`, `growth`)، وعنوان ووصف للسيو، و٢-٣ أسئلة شائعة، ومقالات مرتبطة. الصفحة بتطلع لوحدها على `/features/<id>` وفي المنيو والـsitemap (والـtypecheck بيفشل لو نسيتها).
- اختياري: رسمة توضيحية في `apps/web/src/components/mock/more-mocks.tsx` بنفس الـ`id`. من غيرها بيظهر الكالندر.
- ميزة كانت في `soon` وبقت شغالة: انقلها من `soon` لـ `bullets`. ولو الموديول كله كان `status: "soon"` خليه `"live"`.
- شيل `isNew` من الميزات اللي بقالها أكتر من شهر.

## ٢. سجل "الجديد" (إلزامي)

ضيف عنصر في أول `apps/web/src/content/changelog.ts`: التاريخ، الـ `features` المرتبطة، وعنوان وشرح قصير بالعربي والإنجليزي. بيظهر في `/changelog` وآخر ٣ في الصفحة الرئيسية.

## ٣. لو الميزة بتغير الأسعار أو الأسئلة الشائعة

- الأسعار: `apps/web/src/content/pricing.ts` و `apps/platform/src/lib/pricing.ts` (لازم يفضلوا زي بعض).
- مميزات الباقة الثابتة والأسئلة الشائعة: `apps/web/src/content/ar.ts` و `en.ts`.

## ٤. مقالة في المدونة (مستحسن للميزات الكبيرة)

- ملف جديد في `apps/web/src/content/blog/posts/<slug>.ts` فيه النسختين (`ar` و `en`) والـ`faq`، وضيفه في `registry.ts`.
- الـslug حروف إنجليزي صغيرة وشرط: `whatsapp-booking-for-clinics`.
- التصنيفات في `categories.ts`. مقالات عيلة KeFamily بتاخد `partner: "kechat" | "kepixel" | "kemarq"` عشان يظهر صندوق ولينك لموقعهم.
- اللينكات جوه المقال لصفحة الميزة: العربي `/features/crm`، والإنجليزي `/en/features/crm`. وضيف الـslug في `posts` بتاع الميزة في `feature-pages.ts` عشان يظهر في صفحتها.
- أي معلومة قانونية أو ضريبية أو أسعار ناس تانية: ابحث وتأكد وحط تاريخها.

## ٥. صور المشاركة (OG)

كل صفحة ومقالة ليها صورة ١٢٠٠×٦٣٠ في `apps/web/public/og/{ar,en}/`. بعد أي صفحة أو مقالة جديدة:

```bash
pnpm --filter @keclinic/web og        # بيرسم الناقص بس (محتاج Playwright + Chromium)
pnpm --filter @keclinic/web og --force # يعيد رسم الكل لو غيرت عناوين
```

واعمل commit للصور.

## هيكل الموقع

- المنيو: المميزات (مجمعة في ٤ مجموعات، كل ميزة ليها صفحة)، الحلول (التخصصات، الدكتور الفري لانس، مصر والسعودية)، الأسعار، الموارد (المدونة، الجديد، التكاملات، الأسئلة الشائعة، تواصل)، تواصل معنا. كله في `src/components/site/header.tsx` والفوتر في `footer.tsx`.
- التخصصات: كل تخصص ليه صفحة `/specialties/<slug>` من `apps/web/src/content/specialties.ts` (عشر تخصصات التسجيل + المجمعات). الخدمات وقواعد المتابعة لازم تفضل زي `packages/db/src/templates.ts` و `packages/db/src/crm/templates.ts`. تخصص جديد في التسجيل = عنصر جديد هنا وأيقونة في `specialty-icons.ts`. الموقع لكل العيادات، فالأمثلة والرسومات تبقى متنوعة ومش مركزة على تخصص واحد.
- الأسئلة الشائعة في `/faq` بتتجمع من أسئلة الرئيسية والأسعار و`faqPage` في `ar.ts`/`en.ts`.

## ٦. السيو التقني (بيحصل لوحده)

- `sitemap.xml` بيقرا الصفحات والمقالات والتصنيفات لوحده، وفيه hreflang لكل صفحة.
- `pageMeta()` في `src/lib/meta.ts` بيحط title و description و canonical و hreflang و OG و Twitter.
- البيانات المنظمة (JSON-LD) في `src/lib/schema.ts`: Organization و WebSite و SoftwareApplication في الرئيسية، FAQPage في الرئيسية والأسعار والمقالات، BlogPosting للمقالات، و BreadcrumbList لكل الصفحات الداخلية (من `crumbs` في `<Shell>`).
- تكامل جديد أو حالته اتغيرت: `apps/web/src/content/integrations.ts` (لازم يفضل زي `apps/platform/src/lib/integrations.ts`). بيظهر في `/integrations`.
- صفحة جديدة خالص؟ ضيف مسارها في `PAGES` في `src/lib/site.ts` (والعنوان بتاعها في `scripts/og-images.ts`).

## ٧. قبل الـmerge

```bash
pnpm --filter @keclinic/web typecheck
pnpm --filter @keclinic/web build
```

وبعد الـmerge: الموقع مش بيتنشر لوحده على Coolify، وكل نشر فيه حوالي ١٥ ثانية توقف. جمّع الـPRs واطلب نشر واحد.
