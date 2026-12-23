# LAHZA | لحظة

موقع هدايا رقمية وتجارب مفاجآت شخصية، مبني بـ HTML وCSS وJavaScript بدون Backend.

## تشغيل المشروع

افتح `index.html` مباشرة في المتصفح. اتصال الإنترنت مطلوب لتحميل الخطوط ومكتبة توليد QR من CDN. بقية الموقع يعمل محليًا.

## الملفات

- `index.html`: هيكل الصفحة ومحتواها.
- `style.css`: الهوية البصرية والتصميم المتجاوب.
- `app.js`: التفاعلات، صانع المفاجآت، المعاينات، وQR Studio.
- `config.js`: إعدادات التواصل.
- `favicon.svg`: أيقونة الموقع.

## إعداد واتساب

افتح `config.js` وضع رقم واتساب بكود الدولة، من غير علامة `+` أو مسافات، مثل:

```js
const CONFIG = { whatsapp: "201XXXXXXXXX" };
```

اترك الرقم فارغًا إذا لم يكن رقم التواصل جاهزًا. لن يتم إرسال أي بيانات تلقائيًا.

## نشر GitHub Pages

1. ارفع كل الملفات الموجودة في هذا المجلد إلى جذر مستودع GitHub.
2. افتح المستودع ثم Settings → Pages.
3. اختر Deploy from a branch.
4. اختر الفرع `main` والمجلد `/ (root)` ثم Save.
5. انتظر اكتمال النشر وافتح الرابط الذي يعرضه GitHub Pages.

## التحديث

عدّل الملفات المطلوبة، ثم نفّذ Commit وPush إلى الفرع المحدد للنشر.

## ملاحظات مهمة

- QR Studio يولّد QR للنص أو الرابط الذي يدخله الزائر داخل المتصفح، باستخدام مكتبة QRCode.js من CDN. لا يرفع المحتوى إلى خادم.
- QR لا ينشئ صفحة هدية منشورة تلقائيًا؛ يجب أن يكون الرابط الذي تدخله منشورًا بالفعل إذا أردت أن يفتح صفحة على الإنترنت.
- اختيار الصور في Gift Builder للمعاينة المحلية فقط. إرسال الصور النهائية يتم يدويًا بعد التواصل.
- رقم واتساب غير مضبوط افتراضيًا. أضفه في `config.js` قبل استقبال الطلبات.
- قسم Timeline يحتوي على أمثلة توضيحية، وليست ذكريات أو شهادات عملاء حقيقية.
- لا توجد قاعدة بيانات أو لوحة تحكم أو تخزين دائم للطلبات في هذه النسخة.


## Advanced interactions

- Cinematic intro curtain and section reveal transitions.
- Desktop-only subtle 3D tilt, magnetic buttons, and custom cursor. Touch devices keep the native cursor and avoid tilt processing.
- Interactive memory timeline: select a memory card to expand it.
- Optional ambient soundscape generated locally through Web Audio. It starts only after the visitor taps the sound control; it is not a licensed song or external audio track.
- Experience demo changes use a short cinematic transition.
- All motion respects `prefers-reduced-motion`; heavy pointer effects are disabled on touch screens.

No new backend, API key, or paid service is required for these additions.
