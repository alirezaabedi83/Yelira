# Yelira
جعبه لایتنر فارسی، کاملاً سمت کاربر با React و TypeScript.

## اجرای پروژه روی Windows
فایل ZIP را کامل Extract کنید. پوشه Yelira را در VS Code باز کنید و در Terminal اجرا کنید:

```powershell
npm install
npm run dev
```

آدرس Local که Vite در ترمینال چاپ می‌کند (معمولاً http://localhost:5173) را در مرورگر باز کنید. پروژه برای Node.js 22 طراحی شده است. npm به جای pnpm استفاده شده چون در محیط تولید در دسترس بود. نصب موفق npm فایل package-lock.json را ایجاد می‌کند؛ آن را در مخزن ثبت کنید. اگر PowerShell اجرای npm.ps1 را مسدود کرد از `npm.cmd install` و `npm.cmd run dev` یا ترمینال Command Prompt استفاده کنید.

```powershell
npm run test
npm run typecheck
npm run build
npm run preview
```

## استفاده
ابتدا مجموعه بسازید، سپس کارت عادی یا جای خالی ایجاد کنید. مثال: `پایتخت [[ایران]]، [[تهران]] است.` برای هر عبارت یک کارت مستقل ایجاد می‌شود. در صفحه تنظیمات حالت دقیقه‌ای یا زمان‌دار را برای جلسه بعدی فعال کنید. مطالعه فقط کارت‌های سررسیدشده را شامل می‌شود. آزمون نوشتاری مستقل است. فایل JSON پشتیبان فقط مجموعه‌ها و کارت‌ها را ذخیره می‌کند؛ ورود معتبر پس از تأیید جایگزین داده فعلی می‌شود و جلسه فعال را حذف می‌کند.

## ساختار
- src/types: مدل داده.
- src/lib: منطق مرور، جلسه، Cloze و اعتبارسنجی/بازیابی ذخیره.
- src/components: رابط مطالعه و آزمون.
- src/App.tsx: صفحات و عملیات مدیریت داده.
- src/styles: طراحی واکنش‌گرا.
- tests: تست‌های مستقل Node.

React و React DOM برای رابط؛ Vite برای توسعه و ساخت؛ TypeScript برای کنترل نوع؛ وابستگی‌های @types برای تعاریف React. برای ناوبری از state داخلی استفاده شده و Router اضافه نشده است. فونت محلی سیستم به عنوان جایگزین Vazirmatn استفاده می‌شود؛ هیچ فایل فونت یا تصویر خارجی وجود ندارد.

## وضعیت بررسی
28 تست مستقل در محیط تولید با tsc و Node موفق شدند. npm install به دلیل EAI_AGAIN (DNS registry.npmjs.org) ناموفق بود، بنابراین lockfile ایجاد نشده و typecheck کل رابط، build و تست مرورگر تایید نشده‌اند. برای چک‌لیست تست دستی به TESTING.md مراجعه کنید. پوشه .git شامل کامیت‌های واقعی همین فرایند است، نه تاریخچه ساختگی. محتوای مستندات و سورس با AI تولید شده است.

## VS Code and CSS imports

The project includes `src/vite-env.d.ts` with Vite's client type definitions. If VS Code continues to show an outdated diagnostic after installing dependencies, run **TypeScript: Restart TS Server** from the Command Palette, and select the workspace TypeScript version. For verification, run `npm run typecheck`, `npm test`, and `npm run build`.

The source uses two-space indentation; `.editorconfig` records the formatting preferences. When applying the formatting revision to an existing checkout, preserve your local `package-lock.json` and any other changes you made.
