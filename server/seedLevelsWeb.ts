import type { LevelRecord } from '../src/shared/codelandTypes.ts';

export const SEED_LEVELS_WEB: LevelRecord[] = [
  // =========================================================================
  // UNIT 1: HTML ISLAND (5 Levels: Easy -> Easy -> Medium -> Medium -> Hard)
  // =========================================================================
  {
    id: 'html_lvl_1',
    regionId: 'html_island',
    orderIndex: 1,
    contentVersion: 3,
    difficulty: 'easy',
    unitNumber: 1,
    unitTitleFa: 'واحد ۱ · جزیره HTML',
    nodeType: 'lesson',
    prerequisiteLevelIds: [],
    whyLearnFa:
      'هر وب‌سایتی با یک سند HTML استاندارد شروع می‌شود؛ اول یاد می‌گیرید مرورگر چطور بخش تنظیمات (head) را از بخش دیدنی (body) جدا می‌کند.',
    unlocksNextFa: 'تیترها، پاراگراف و تأکید متن',
    titleFa: 'اسکلت یک صفحه HTML و متاتگ‌ها',
    titleEn: 'Anatomy of an HTML Document',
    xpReward: 50,
    estimatedMinutes: 4,
    lesson: {
      titleFa: 'ساختار اصلی سند HTML5 و تنظیمات صفحه',
      titleEn: 'HTML5 Document Skeleton',
      summaryFa:
        'هر صفحه وب با <!DOCTYPE html> شروع می‌شود و شامل <head> برای تنظیمات (مثل charset، viewport، لینک CSS) و <body> برای محتوای دیدنی است.',
      bodyFa:
        'خط اول هر فایل مدرن HTML5 همیشه <!DOCTYPE html> است تا مرورگر صفحه را در حالت استاندارد نمایش دهد. تگ <html> کل صفحه را در بر می‌گیرد و برای سایت‌های فارسی ویژگی‌های lang="fa" و dir="rtl" می‌گیرد. درون <html> دو بخش اصلی داریم: بخش <head> که تنظیمات پشت‌صحنه مثل <meta charset="UTF-8" /> (پشتیبانی از حروف فارسی)، <meta name="viewport" content="width=device-width, initial-scale=1.0" /> (نمایش درست در موبایل)، <title> عنوان تب مرورگر و اتصال فایل استایل با <link rel="stylesheet" href="style.css" /> را نگه می‌دارد. بخش <body> تمام متن‌ها، عکس‌ها و دکمه‌هایی را در بر می‌گیرد که کاربر روی صفحه می‌بیند و می‌توانید قبل از بسته شدن آن فایل جاوااسکریپت را با <script src="app.js"></script> متصل کنید.',
      keyTakeawayFa:
        'تنظیمات تب مرورگر، viewport موبایل و اتصال CSS در <head> و محتوای دیدنی کاربر در <body> نوشته می‌شود.',
      codeLanguage: 'html',
      codeSnippet: `<!DOCTYPE html>
<html lang="fa" dir="rtl">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>سرزمین کد</title>
    <link rel="stylesheet" href="styles.css" />
  </head>
  <body>
    <h1>سلام دنیا!</h1>
    <p>اولین صفحه استاندارد HTML من.</p>
    <script src="app.js"></script>
  </body>
</html>`,
      commonMistakeTitleFa: 'اشتباه رایج: گذاشتن متن یا تیتر داخل <head>',
      commonMistakeExplainFa:
        'بخش <head> برای متادیتا، عنوان تب مرورگر و اتصال فایل CSS است؛ هر متنی که می‌خواهید داخل خود صفحه دیده شود باید داخل <body> باشد.',
      liveSandboxHtml: `<div style="font-family: Tahoma, sans-serif; direction: rtl; padding: 14px; background: #f8fafc; border-radius: 12px;">
  <h1 style="color: #0284c7; margin: 0 0 8px;">سلام دنیا!</h1>
  <p style="color: #334155; margin: 0;">این محتوا داخل body قرار دارد و روی صفحه دیده می‌شود.</p>
</div>`,
    },
    interactiveExercises: [
      {
        kind: 'predict_output',
        id: 'ex_html1_easy_predict',
        difficulty: 'easy',
        conceptId: 'concept_html_skeleton',
        conceptTitleFa: 'جایگاه محتوای دیدنی در سند HTML',
        promptFa: 'گام ۱ (آسان): اگر کد زیر در مرورگر باز شود، کدام عبارت داخل صفحه سفید مرورگر نمایش داده می‌شود؟',
        hintFa: 'تفاوت میان عنوان تب مرورگر و محتوای بدنه اصلی سند را بررسی کنید.',
        codeLanguage: 'html',
        code: `<head>\n  <title>تب بالای مرورگر</title>\n</head>\n<body>\n  <h1>خوش آمدید</h1>\n</body>`,
        options: [
          {
            label: 'تب بالای مرورگر',
            misconceptionFa:
              'این متن داخل <title> در <head> است و فقط در عنوان تب بالای مرورگر نمایش داده می‌شود، نه وسط صفحه.',
          },
          { label: 'خوش آمدید' },
          {
            label: 'هر دو عبارت با هم داخل صفحه',
            misconceptionFa: 'فقط عناصر داخل <body> درون صفحه رندر می‌شوند.',
          },
        ],
        correctIndex: 1,
        successExplanationFa: 'آفرین! تمام متن‌ها و المان‌های دیدنی صفحه همیشه داخل <body> قرار می‌گیرند.',
        repairQuestionFa: 'محتوای قابل مشاهده صفحه وب در کدام تگ نوشته می‌شود؟',
        repairOptionsFa: ['<head>', '<body>', '<meta>'],
        repairCorrectIndex: 1,
        simplerExampleCode: '<body>\n  <h1>سلام</h1>\n</body>',
      },
      {
        kind: 'fill_blank',
        id: 'ex_html1_med_fill',
        difficulty: 'medium',
        conceptId: 'concept_html_skeleton',
        conceptTitleFa: 'راست‌چین کردن صفحه فارسی',
        promptFa: 'گام ۲ (متوسط): برای اینکه صفحه HTML فارسی به صورت راست‌به‌چپ (RTL) چیده شود، جای خالی را کامل کنید:',
        hintFa: 'کد سه‌حرفی استاندارد جهت نمایش از راست به چپ را انتخاب کنید.',
        codeLanguage: 'html',
        beforeBlank: '<html lang="fa" dir="',
        afterBlank: '">\n  <body>سلام!</body>\n</html>',
        tokens: ['ltr', 'rtl', 'fa', 'utf8'],
        correctToken: 'rtl',
        tokenMisconceptions: {
          ltr: 'ltr مخفف Left-to-Right (چپ‌به‌راست) برای زبان انگلیسی است.',
          fa: 'fa کد زبان در ویژگی lang است، نه جهت نمایش.',
          utf8: 'UTF-8 نوع کدگذاری کاراکترهاست و ربطی به راست‌چین بودن ندارد.',
        },
        successExplanationFa: 'دقیق! ویژگی dir="rtl" باعث می‌شود متن و نشانه‌گذاری فارسی منظم و راست‌چین نمایش داده شوند.',
        repairQuestionFa: 'کدام ویژگی جهت صفحه را راست‌به‌چپ می‌کند؟',
        repairOptionsFa: ['lang="rtl"', 'dir="center"', 'dir="rtl"'],
        repairCorrectIndex: 2,
        simplerExampleCode: '<html lang="fa" dir="rtl">',
      },
      {
        kind: 'order_lines',
        id: 'ex_html1_hard_order',
        difficulty: 'hard',
        conceptId: 'concept_html_skeleton',
        conceptTitleFa: 'ساختار ترتیبی استاندارد سند HTML5',
        promptFa: 'گام ۳ (چالشی): خطوط زیر را از بالا به پایین طوری بچینید که یک سند HTML5 کامل و استاندارد ساخته شود:',
        hintFa: 'ابتدا نوع سند را مشخص کنید، سپس ریشه سند، بخش تنظیمات، بدنه و در نهایت بستن ریشه.',
        codeLanguage: 'html',
        correctOrder: [
          '<!DOCTYPE html>',
          '<html lang="fa">',
          '  <head><title>کد</title></head>',
          '  <body><h1>سلام</h1></body>',
          '</html>',
        ],
        initialScrambled: [
          '  <body><h1>سلام</h1></body>',
          '<!DOCTYPE html>',
          '</html>',
          '  <head><title>کد</title></head>',
          '<html lang="fa">',
        ],
        orderMisconceptionFa:
          'در یک فایل HTML5 ابتدا اعلان DOCTYPE، سپس تگ باز html، درون آن head پیش از body و در پایان </html> می‌آید.',
        successExplanationFa: 'فوق‌العاده! ترتیب استاندارد سند HTML را کاملاً دقیق چیدید.',
        repairQuestionFa: 'کدام خط باید اولین خط یک فایل HTML5 باشد؟',
        repairOptionsFa: ['<body>', '<!DOCTYPE html>', '<head>'],
        repairCorrectIndex: 1,
        simplerExampleCode: '<!DOCTYPE html>\n<html>\n  <head></head>\n  <body></body>\n</html>',
      },
    ],
    questions: [
      {
        id: 'html_1_q1',
        questionFa: 'خط <!DOCTYPE html> در ابتدای فایل چه نقشی دارد؟',
        optionsFa: [
          'فونت فارسی را فعال می‌کند',
          'اعلام استاندارد HTML5 به مرورگر',
          'صفحه را راست‌چین می‌کند',
          'فایل CSS را متصل می‌کند',
        ],
        correctIndex: 1,
        explanationFa: 'اعلان <!DOCTYPE html> مرورگر را در حالت استاندارد HTML5 قرار می‌دهد.',
        hintFa: 'نام این دستور به معنی «نوع سند» است.',
      },
      {
        id: 'html_1_q2',
        questionFa: 'کدام تگ تمام محتوای قابل مشاهده توسط کاربر را در خود جای می‌دهد؟',
        optionsFa: ['<head>', '<meta>', '<body>', '<title>'],
        correctIndex: 2,
        explanationFa: 'تگ <body> بدنه اصلی صفحه است و تمام متن‌ها، عکس‌ها و دکمه‌ها داخل آن قرار می‌گیرند.',
        hintFa: 'به بخش «بدنه» صفحه فکر کنید.',
      },
      {
        id: 'html_1_q3',
        questionFa: 'متاتگ viewport در <head> چه کمکی به وب‌سایت می‌کند؟',
        optionsFa: [
          'کدهای JavaScript را اجرا می‌کند',
          'حجم عکس‌ها را کم می‌کند',
          'رنگ پس‌زمینه را عوض می‌کند',
          'عرض صفحه را متناسب با صفحه موبایل تنظیم می‌کند',
        ],
        correctIndex: 3,
        explanationFa:
          'بدون meta viewport، مرورگر موبایل صفحه دسکتاپ را کوچک‌شده نشان می‌دهد و کاربر مجبور به زوم می‌شود.',
        hintFa: 'این تگ به ریسپانسیو بودن در گوشی مربوط است.',
      },
      {
        id: 'html_1_q4',
        questionFa: 'ویژگی dir="rtl" روی تگ <html> چه کاری انجام می‌دهد؟',
        optionsFa: [
          'جهت متن و چیدمان را راست‌به‌چپ می‌کند',
          'صفحه را به حالت تاریک می‌برد',
          'کدها را رمزنگاری می‌کند',
          'حجم صفحه را کاهش می‌دهد',
        ],
        correctIndex: 0,
        explanationFa: 'مقدار rtl مخفف Right-to-Left است و برای زبان‌هایی مثل فارسی ضروری است.',
        hintFa: 'RTL جهت نگارش فارسی است.',
      },
      {
        id: 'html_1_q5',
        questionFa: 'چرا از <meta charset="UTF-8" /> استفاده می‌کنیم؟',
        optionsFa: [
          'برای افزایش سرعت اینترنت کاربر',
          'برای نمایش درست حروف فارسی و کاراکترها',
          'برای ساخت جدول در صفحه',
          'برای اجرای کدهای JavaScript',
        ],
        correctIndex: 1,
        explanationFa: 'کدگذاری UTF-8 از تمام حروف فارسی، انگلیسی و ایموجی‌ها پشتیبانی می‌کند.',
        hintFa: 'بدون آن متن فارسی به هم می‌ریزد.',
      },
    ],
  },
  {
    id: 'html_lvl_2',
    regionId: 'html_island',
    orderIndex: 2,
    contentVersion: 3,
    difficulty: 'easy',
    unitNumber: 1,
    unitTitleFa: 'واحد ۱ · جزیره HTML',
    nodeType: 'lesson',
    prerequisiteLevelIds: ['html_lvl_1'],
    whyLearnFa:
      'پس از شناخت اسکلت صفحه، یاد می‌گیرید چطور تیتر اصلی (h1)، زیرتیتر (h2)، پاراگراف (p) و ظرف‌های <div> و <span> را تمیز ساختاردهی کنید.',
    unlocksNextFa: 'لینک‌ها، تصاویر و Attributeها',
    titleFa: 'تیترها، پاراگراف، تأکید متن و ظرف‌ها',
    titleEn: 'Headings, Paragraphs & Containers',
    xpReward: 55,
    estimatedMinutes: 4,
    lesson: {
      titleFa: 'ساختاردهی متن با تگ‌های تایپوگرافی و ظرف‌ها',
      titleEn: 'Structuring Text Content',
      summaryFa:
        'برای تیترها از <h1> تا <h6>، برای متن عادی از <p>، برای تأکید معنایی از <strong> و <em> و برای گروه‌بندی از <div> و <span> استفاده می‌کنیم.',
      bodyFa:
        'تگ <h1> مهم‌ترین تیتر صفحه است و بهتر است در هر صفحه فقط یک بار برای عنوان اصلی استفاده شود؛ تیترهای <h2> تا <h6> برای بخش‌های کوچک‌ترند. تگ <p> یک پاراگراف می‌سازد. اگر می‌خواهید عبارتی را با اهمیت بالا ضخیم کنید، به جای <b> از <strong> و برای تأکید کج به‌جای <i> از <em> استفاده کنید تا معنای متن برای موتور جستجو و صفحه‌خوان مشخص شود. برای گروه‌بندی بلوکی چند المان از <div> (که سطر جدید می‌گیرد) و برای تغییر بخشی از متن داخل یک خط از <span> (درون‌خطی) استفاده می‌کنیم.',
      keyTakeawayFa: 'تگ‌های <h1> تا <h6> سلسله‌مراتب معنایی می‌سازند؛ <div> بلوکی و <span> درون‌خطی است.',
      codeLanguage: 'html',
      codeSnippet: `<article>
  <h1>آموزش طراحی وب مدرن</h1>
  <p>
    یادگیری <strong>HTML</strong> اولین قدم برای ساخت
    <em>وب‌سایت‌های استاندارد</em> با <span class="badge">کد تمیز</span> است.
  </p>
  <div class="summary-box">
    <h2>چرا ساختار مهم است؟</h2>
    <p>کد منظم هم برای کاربر و هم برای SEO بهتر است.</p>
  </div>
</article>`,
      commonMistakeTitleFa: 'اشتباه رایج: فراموشی اسلش / در تگ پایانی',
      commonMistakeExplainFa: 'بسیاری از مبتدی‌ها به‌جای </p> دوباره <p> می‌نویسند یا چند <h1> پشت هم می‌گذارند.',
      liveSandboxHtml: `<div style="font-family: Tahoma, sans-serif; direction: rtl; padding: 14px; background: #f8fafc; border-radius: 12px;">
  <h1 style="color: #0284c7; margin: 0 0 6px;">آموزش طراحی وب</h1>
  <h2 style="color: #334155; font-size: 15px; margin: 0 0 6px;">فصل اول: تایپوگرافی</h2>
  <p style="color: #475569; margin: 0;">این یک <span style="color:#0284c7;font-weight:bold;">متن تأکیدشده</span> داخل پاراگراف است.</p>
</div>`,
    },
    interactiveExercises: [
      {
        kind: 'predict_output',
        id: 'ex_html2_easy_predict',
        difficulty: 'easy',
        conceptId: 'concept_html_headings',
        conceptTitleFa: 'سلسله‌مراتب تیترها (h1 در برابر h3)',
        promptFa: 'گام ۱ (آسان): اگر کد زیر در مرورگر اجرا شود، کدام جمله به عنوان تیتر اصلی و بزرگ‌تر دیده می‌شود؟',
        hintFa: 'در تیترهای HTML هرچه شماره کمتر باشد اهمیت و اندازه بیشتر است.',
        codeLanguage: 'html',
        code: '<h3>پیشنهاد امروز</h3>\n<h1>سفر به سرزمین کد</h1>\n<p>شروع مسیر طراحی وب</p>',
        options: [
          {
            label: 'پیشنهاد امروز',
            misconceptionFa: 'این خط داخل <h3> است؛ اول نوشتن در فایل به معنی بزرگ‌تر بودن نیست.',
          },
          {
            label: 'شروع مسیر طراحی وب',
            misconceptionFa: 'این متن داخل <p> (پاراگراف معمولی) قرار دارد.',
          },
          { label: 'سفر به سرزمین کد' },
        ],
        correctIndex: 2,
        successExplanationFa: 'دقیقاً! <h1> بالاترین سطح تیتر است.',
        repairQuestionFa: 'کدام تگ بالاترین اهمیت تیتر را دارد؟',
        repairOptionsFa: ['<h3>', '<h1>', '<p>'],
        repairCorrectIndex: 1,
        simplerExampleCode: '<h1>تیتر اصلی</h1>\n<h2>زیرتیتر</h2>',
      },
      {
        kind: 'find_bug',
        id: 'ex_html2_med_bug',
        difficulty: 'medium',
        conceptId: 'concept_html_headings',
        conceptTitleFa: 'کشف تگ بسته نشده',
        promptFa: 'گام ۲ (متوسط): روی خطی کلیک کنید که تگ پایانی آن اشتباه بسته شده است:',
        hintFa: 'در تگ پایانی همیشه علامت ممیز (/) پیش از نام تگ می‌آید.',
        codeLanguage: 'html',
        lines: [
          '<article>',
          '  <h2>مسیر یادگیری</h2>',
          '  <p>قدم اول: آشنایی با تگ‌ها<p>',
          '</article>',
        ],
        bugLineIndex: 2,
        lineFeedbackFa: [
          'خط ۱ <article> درست باز شده است.',
          'خط ۲ <h2> و </h2> درست هستند.',
          'آفرین! در انتهای خط ۳ به‌جای </p> دوباره <p> نوشته شده است.',
          'خط ۴ </article> درست بسته شده است.',
        ],
        fixedLine: '  <p>قدم اول: آشنایی با تگ‌ها</p>',
        successExplanationFa: 'عالی! هر تگ متنی باید با </نام_تگ> بسته شود.',
        repairQuestionFa: 'شکل صحیح بستن تگ پاراگراف چیست؟',
        repairOptionsFa: ['<p>', '<end-p>', '</p>'],
        repairCorrectIndex: 2,
        simplerExampleCode: '<p>متن نمونه</p>',
      },
      {
        kind: 'order_lines',
        id: 'ex_html2_hard_order',
        difficulty: 'hard',
        conceptId: 'concept_html_headings',
        conceptTitleFa: 'ساختار تودرتو (Nesting)',
        promptFa: 'گام ۳ (چالشی): خطوط را طوری مرتب کنید که یک کارت <article> با تیتر و پاراگراف به ترتیب صحیح باز و بسته شود:',
        hintFa: 'ظرف بیرونی اول باز می‌شود و پس از محتوای داخلی بسته خواهد شد.',
        codeLanguage: 'html',
        correctOrder: [
          '<article>',
          '  <h1>نکته روز</h1>',
          '  <p>کد تمیز یعنی کد خوانا.</p>',
          '</article>',
        ],
        acceptableOrders: [
          [
            '<article>',
            '  <p>کد تمیز یعنی کد خوانا.</p>',
            '  <h1>نکته روز</h1>',
            '</article>',
          ],
        ],
        orderMisconceptionFa:
          'ظرف <article> باید اول باز و آخر بسته شود و تگ‌های داخلی میان آن دو قرار بگیرند.',
        initialScrambled: [
          '  <p>کد تمیز یعنی کد خوانا.</p>',
          '<article>',
          '</article>',
          '  <h1>نکته روز</h1>',
        ],
        successExplanationFa: 'فوق‌العاده! تمام قوانین Nesting رعایت شد.',
        repairQuestionFa: 'کدام تگ باید آخر از همه بسته شود؟',
        repairOptionsFa: ['</article>', '</h1>', '</p>'],
        repairCorrectIndex: 0,
        simplerExampleCode: '<article>\n  <p>سلام</p>\n</article>',
      },
    ],
    questions: [
      {
        id: 'html_2_q1',
        questionFa: 'کدام تگ بالاترین سطح اهمیت در تیترهای HTML را دارد؟',
        optionsFa: ['<h6>', '<h1>', '<header>', '<p>'],
        correctIndex: 1,
        explanationFa: 'در سلسله‌مراتب تیترها، <h1> بالاترین اهمیت و <h6> کمترین سطح تیتر را دارد.',
        hintFa: 'شماره کوچک‌تر به معنای اولویت بالاتر است.',
      },
      {
        id: 'html_2_q2',
        questionFa: 'برای ساخت یک پاراگراف متن معمولی از کدام تگ استفاده می‌شود؟',
        optionsFa: ['<text>', '<para>', '<p>', '<span>'],
        correctIndex: 2,
        explanationFa: 'تگ <p> مخفف Paragraph است و یک بلوک پاراگراف جدید ایجاد می‌کند.',
        hintFa: 'حرف اول کلمه Paragraph.',
      },
      {
        id: 'html_2_q3',
        questionFa: 'تفاوت اصلی تگ <strong> با <b> چیست؟',
        optionsFa: [
          '<strong> فقط متن را رنگی می‌کند',
          '<b> جدیدتر از <strong> است',
          '<b> فقط در موبایل کار می‌کند',
          '<strong> علاوه بر ضخیم کردن، اهمیت معنایی منتقل می‌کند',
        ],
        correctIndex: 3,
        explanationFa: 'تگ <strong> یک تگ معنایی است که اهمیت کلمه را برای دسترسی‌پذیری و موتورهای جستجو مشخص می‌کند.',
        hintFa: 'HTML مدرن روی معنای محتوا تأکید دارد.',
      },
      {
        id: 'html_2_q4',
        questionFa: 'چند تگ <h1> در یک صفحه استاندارد مقاله توصیه می‌شود؟',
        optionsFa: [
          'معمولاً یک بار برای عنوان اصلی',
          'به ازای هر پاراگراف یک عدد',
          'حداقل ۵ عدد در صفحه',
          'اصلاً نباید استفاده شود',
        ],
        correctIndex: 0,
        explanationFa: 'داشتن یک <h1> یکتا برای موضوع اصلی صفحه، ساختار سند را شفاف و برای SEO ایده‌آل می‌کند.',
        hintFa: 'هر کتاب معمولاً یک عنوان اصلی روی جلد دارد.',
      },
      {
        id: 'html_2_q5',
        questionFa: 'کدام تگ برای انتخاب بخشی از متن درون یک خط بدون شکستن سطر مناسب‌تر است؟',
        optionsFa: ['<div>', '<span>', '<section>', '<article>'],
        correctIndex: 1,
        explanationFa: 'تگ <span> یک ظرف درون‌خطی (Inline) است در حالی که <div> به صورت بلوکی خط را می‌شکند.',
        hintFa: 'به تفاوت ظرف بلوکی و درون‌خطی فکر کنید.',
      },
    ],
  },
  {
    id: 'html_lvl_3',
    regionId: 'html_island',
    orderIndex: 3,
    contentVersion: 3,
    difficulty: 'medium',
    unitNumber: 1,
    unitTitleFa: 'واحد ۱ · جزیره HTML',
    nodeType: 'lesson',
    prerequisiteLevelIds: ['html_lvl_2'],
    whyLearnFa:
      'صفحه وب بدون لینک و تصویر زنده نیست؛ یاد می‌گیرید چطور با Attributeها آدرس نسبی/مطلق و متن جایگزین بنویسید.',
    unlocksNextFa: 'لیست‌ها، جدول و تگ‌های معنایی',
    titleFa: 'لینک‌ها، تصاویر و مسیرهای آدرس‌دهی',
    titleEn: 'Links, Images & Attributes',
    xpReward: 60,
    estimatedMinutes: 4,
    lesson: {
      titleFa: 'اتصال صفحات و نمایش تصویر با ویژگی‌ها',
      titleEn: 'Connecting Pages & Media',
      summaryFa:
        'ویژگی‌ها (Attributes) اطلاعات اضافی به تگ می‌دهند؛ مثل href برای لینک <a> و src و alt برای تصویر <img>.',
      bodyFa:
        'تگ <a> با ویژگی href آدرس مقصد لینک را مشخص می‌کند. اگر بخواهید لینک در تب جدید باز شود از target="_blank" به همراه rel="noopener noreferrer" استفاده کنید تا امنیت تب جدید حفظ شود. آدرس‌دهی می‌تواند مطلق (با https://...) برای سایت‌های بیرونی یا نسبی (مثل images/logo.png یا /about) برای فایل‌های داخلی سایت باشد. تگ <img> تگ خودبسته است و دو ویژگی حیاتی دارد: src (آدرس تصویر) و alt (متن جایگزین برای زمانی که عکس لود نشود یا کاربر از صفحه‌خوان استفاده کند).',
      keyTakeawayFa: 'هرگز تگ <img> را بدون ویژگی alt رها نکنید؛ برای لینک از href و برای تصویر از src استفاده کنید.',
      codeLanguage: 'html',
      codeSnippet: `<a href="https://instagram.com/codeland.ir" target="_blank" rel="noopener noreferrer">
  صفحه اینستاگرام سرزمین کد
</a>

<img
  src="images/robot-mascot.png"
  alt="ربات راهنمای سرزمین کد"
  width="160"
  height="160"
/>`,
      commonMistakeTitleFa: 'اشتباه رایج: جابه‌جا نوشتن href و src',
      commonMistakeExplainFa:
        'لینک <a> از href استفاده می‌کند و تصویر <img> از src؛ فراموش کردن alt نیز دسترس‌پذیری سایت را خراب می‌کند.',
      liveSandboxHtml: `<div style="font-family: Tahoma, sans-serif; direction: rtl; padding: 14px; background: #f8fafc; border-radius: 12px; display: grid; gap: 10px;">
  <a href="#preview" style="color: #0284c7; font-weight: bold; text-decoration: none;">لینک نمونه داخلی (Relative)</a>
  <div style="padding: 10px; border: 1px dashed #94a3b8; border-radius: 8px; font-size: 13px; color: #475569;">
    اگر تصویر لود نشود متن ویژگی alt جای آن دیده می‌شود!
  </div>
</div>`,
    },
    interactiveExercises: [
      {
        kind: 'predict_output',
        id: 'ex_html3_easy_predict',
        difficulty: 'easy',
        conceptId: 'concept_html_links_media',
        conceptTitleFa: 'رفتار لینک در تب جدید',
        promptFa: 'گام ۱ (آسان): اگر کاربر روی لینک زیر کلیک کند چه اتفاقی می‌افتد؟',
        hintFa: 'نقش ویژگی target را هنگام باز شدن آدرس بررسی کنید.',
        codeLanguage: 'html',
        code: '<a href="https://example.com" target="_blank" rel="noopener noreferrer">مشاهده راهنما</a>',
        options: [
          { label: 'صفحه مقصد در یک تب جدید باز می‌شود' },
          {
            label: 'متن لینک پاک می‌شود',
            misconceptionFa:
              'ویژگی target="_blank" فقط نحوه باز شدن صفحه در تب جدید را تعیین می‌کند و متن لینک را تغییر نمی‌دهد یا حذف نمی‌کند.',
          },
          {
            label: 'تصویر دانلود می‌شود',
            misconceptionFa: 'تگ <a> یک پیوند متنی است و اینجا ویژگی download ندارد.',
          },
        ],
        correctIndex: 0,
        successExplanationFa: 'دقیقاً! target="_blank" تب جدید باز می‌کند.',
        repairQuestionFa: 'کدام مقدار target لینک را در تب جدید باز می‌کند؟',
        repairOptionsFa: ['_self', '_blank', '_top'],
        repairCorrectIndex: 1,
        simplerExampleCode: '<a href="/docs" target="_blank" rel="noopener noreferrer">مستندات</a>',
      },
      {
        kind: 'fill_blank',
        id: 'ex_html3_med_fill',
        difficulty: 'medium',
        conceptId: 'concept_html_links_media',
        conceptTitleFa: 'ویژگی مقصد لینک',
        promptFa: 'گام ۲ (متوسط): ویژگی درست برای تعیین آدرس مقصد در تگ <a> را انتخاب کنید:',
        hintFa: 'تگ پیوند در HTML از مخفف Hypertext Reference استفاده می‌کند.',
        codeLanguage: 'html',
        beforeBlank: '<a ',
        afterBlank: '="https://codeland.ir">ورود به سرزمین کد</a>',
        tokens: ['src', 'href', 'alt', 'link'],
        correctToken: 'href',
        tokenMisconceptions: {
          src: 'src برای منابع تعبیه‌شده مثل <img> است نه تگ لینک <a>.',
          alt: 'alt متن جایگزین تصویر است.',
          link: 'در HTML ویژگی link برای مقصد تگ <a> وجود ندارد.',
        },
        successExplanationFa: 'آفرین! href آدرس لینک را مشخص می‌کند.',
        repairQuestionFa: 'آدرس مقصد در تگ <a> با چه ویژگی تعریف می‌شود؟',
        repairOptionsFa: ['src', 'url', 'href'],
        repairCorrectIndex: 2,
        simplerExampleCode: '<a href="https://codeland.ir">سایت</a>',
      },
      {
        kind: 'find_bug',
        id: 'ex_html3_hard_bug',
        difficulty: 'hard',
        conceptId: 'concept_html_links_media',
        conceptTitleFa: 'تشخیص اشتباه دسترس‌پذیری و آدرس‌دهی در تصویر',
        promptFa:
          'گام ۳ (چالشی): این کارت لینک‌دار یک ایراد در نمایش تصویر و استاندارد دسترسی دارد (لینک درست است). روی خط مشکل‌دار کلیک کنید:',
        hintFa: 'ویژگی آدرس فایل عکس و متن جایگزین آن را دقیق کنترل کنید.',
        codeLanguage: 'html',
        lines: [
          '<section class="hero-card">',
          '  <h2>راهنمای شروع</h2>',
          '  <a href="/lessons" target="_blank" rel="noopener noreferrer">شروع درس</a>',
          '  <img href="images/hero.png" width="240" />',
          '  <p>مسیر یادگیری قدم‌به‌قدم</p>',
          '</section>',
        ],
        bugLineIndex: 3,
        lineFeedbackFa: [
          'خط ۱ تگ <section> سالم است.',
          'خط ۲ تیتر <h2> مشکلی ندارد.',
          'خط ۳ لینک <a> با href و rel کاملاً استاندارد است.',
          'دقیقاً! در خط ۴ تگ <img> به‌جای src از href استفاده کرده و ویژگی alt را هم فراموش کرده است.',
          'خط ۵ پاراگراف ساده و سالم است.',
          'خط ۶ بستن <section> درست است.',
        ],
        fixedLine: '  <img src="images/hero.png" alt="بنر شروع درس" width="240" />',
        successExplanationFa: 'عالی! تصویر همیشه با src آدرس‌دهی می‌شود و با alt توصیف می‌شود.',
        repairQuestionFa: 'کدام ویژگی آدرس عکس را به تگ <img> می‌دهد؟',
        repairOptionsFa: ['src', 'href', 'target'],
        repairCorrectIndex: 0,
        simplerExampleCode: '<img src="logo.png" alt="لوگو" />',
      },
    ],
    questions: [
      {
        id: 'html_3_q1',
        questionFa: 'کدام ویژگی در تگ <a> آدرس مقصد لینک را تعیین می‌کند؟',
        optionsFa: ['src', 'link', 'href', 'url'],
        correctIndex: 2,
        explanationFa: 'ویژگی href مخفف Hypertext Reference است و مقصد لینک را مشخص می‌کند.',
        hintFa: 'تگ <img> از src استفاده می‌کند، اما تگ <a> ویژگی مخصوص به خودش را دارد.',
      },
      {
        id: 'html_3_q2',
        questionFa: 'نقش ویژگی alt در تگ <img> چیست؟',
        optionsFa: [
          'تغییر رنگ حاشیه تصویر',
          'بزرگ‌نمایی هنگام کلیک',
          'کاهش حجم تصویر',
          'متن جایگزین برای صفحه‌خوان و خطای لود',
        ],
        correctIndex: 3,
        explanationFa: 'متن alt توسط ابزارهای نابینایان خوانده می‌شود و در صورت خطای لود عکس نمایش داده می‌شود.',
        hintFa: 'alt مخفف Alternative Text است.',
      },
      {
        id: 'html_3_q3',
        questionFa: 'کدام نمونه یک مسیر نسبی (Relative Path) برای فایل تصویر است؟',
        optionsFa: [
          'images/banner.png',
          'https://codeland.ir/banner.png',
          'http://example.com/a.jpg',
          'mailto:hi@codeland.ir',
        ],
        correctIndex: 0,
        explanationFa: 'مسیر نسبی بدون دامنه و پروتکل (https) نسبت به پوشه فعلی آدرس‌دهی می‌شود.',
        hintFa: 'مسیر بدون https:// را پیدا کنید.',
      },
      {
        id: 'html_3_q4',
        questionFa: 'تگ <img> از نظر بستن تگ چه ویژگی خاصی دارد؟',
        optionsFa: [
          'حتماً </img> لازم دارد',
          'یک تگ خالی (Void) بدون تگ پایانی است',
          'فقط داخل <p> کار می‌کند',
          'نیازی به src ندارد',
        ],
        correctIndex: 1,
        explanationFa: 'تگ‌هایی مثل <img>، <br> و <meta> محتوای متنی داخل خود ندارند و Void Element هستند.',
        hintFa: 'آیا تا به حال </img> در کد استاندارد دیده‌اید؟',
      },
      {
        id: 'html_3_q5',
        questionFa: 'در یک تگ HTML، جفتِ name="value" چه نامیده می‌شود؟',
        optionsFa: ['Selector', 'Protocol', 'Attribute', 'Function'],
        correctIndex: 2,
        explanationFa: 'به ویژگی‌هایی که داخل تگ باز قرار می‌گیرند (مثل href یا src) Attribute گفته می‌شود.',
        hintFa: 'تیتر انگلیسی این درس را مرور کنید.',
      },
    ],
  },
  {
    id: 'html_lvl_4',
    regionId: 'html_island',
    orderIndex: 4,
    contentVersion: 3,
    difficulty: 'medium',
    unitNumber: 1,
    unitTitleFa: 'واحد ۱ · جزیره HTML',
    nodeType: 'lesson',
    prerequisiteLevelIds: ['html_lvl_3'],
    whyLearnFa:
      'به‌جای پر کردن صفحه با divهای بی‌معنی، لیست‌ها، جدول‌های ساده و تگ‌های معنایی صفحه را برای کاربر و گوگل شفاف می‌کنند.',
    unlocksNextFa: 'فرم‌ها و دریافت ورودی کاربر',
    titleFa: 'لیست‌ها، جدول‌ها و تگ‌های معنایی',
    titleEn: 'Lists, Tables & Semantic HTML5',
    xpReward: 65,
    estimatedMinutes: 5,
    lesson: {
      titleFa: 'نظم‌دهی با لیست‌ها، جدول و Semantic Tags',
      titleEn: 'Lists, Tables & Semantic Layout',
      summaryFa:
        'برای لیست ترتیبی از <ol> و غیرترتیبی از <ul>، برای جدول از <table> (با <tr> و <td>/<th>) و برای بخش‌های صفحه از <header>، <nav>، <main> و <footer> استفاده می‌کنیم.',
      bodyFa:
        'هر آیتم داخل لیست باید در تگ <li> قرار بگیرد؛ <ul> لیست نقطه‌ای و <ol> لیست شماره‌دار می‌سازد. برای نمایش داده‌های جدولی ساده از <table> استفاده می‌کنیم که هر سطر آن <tr> و خانه‌های سرستون آن <th> یا داده‌های آن <td> است. در HTML مدرن، به جای اینکه کل صفحه را با <div> پر کنیم، از تگ‌های معنایی کمک می‌گیریم: <header> برای سرصفحه، <nav> برای منوی ناوبری، <main> برای محتوای اصلی یکتای صفحه و <footer> برای بخش پایانی صفحه (فوتر).',
      keyTakeawayFa: 'کدهای Semantic خوانایی پروژه را بالا می‌برند و به ابزارهای دسترسی‌پذیری کمک می‌کنند.',
      codeLanguage: 'html',
      codeSnippet: `<header>
  <nav>
    <ul>
      <li><a href="#map">نقشه</a></li>
      <li><a href="#profile">پروفایل</a></li>
    </ul>
  </nav>
</header>
<main>
  <section>
    <h2>مراحل امروز</h2>
    <ol>
      <li>مرور درس</li>
      <li>حل آزمون</li>
    </ol>
  </section>
</main>
<footer>بخش پایانی صفحه · سرزمین کد</footer>`,
      commonMistakeTitleFa: 'اشتباه رایج: قرار دادن متن مستقیم داخل <ul> بدون <li>',
      commonMistakeExplainFa: 'فرزندان مستقیم <ul> و <ol> همیشه باید تگ <li> باشند.',
      liveSandboxHtml: `<div style="font-family: Tahoma, sans-serif; direction: rtl; padding: 14px; background: #f8fafc; border-radius: 12px;">
  <nav style="margin-bottom: 10px;">
    <strong>منوی درس:</strong>
  </nav>
  <ol style="margin: 0 0 10px; padding-right: 20px; color: #334155;">
    <li>مرور مثال</li>
    <li>حل تمرین</li>
  </ol>
  <footer style="font-size: 12px; color: #64748b; border-top: 1px solid #e2e8f0; padding-top: 6px;">بخش پایانی صفحه (فوتر)</footer>
</div>`,
    },
    interactiveExercises: [
      {
        kind: 'predict_output',
        id: 'ex_html4_easy_predict',
        difficulty: 'easy',
        conceptId: 'concept_html_lists_semantic',
        conceptTitleFa: 'تفاوت لیست ترتیبی و نقطه‌ای',
        promptFa: 'گام ۱ (آسان): کد زیر به چه شکلی روی صفحه نمایش داده می‌شود؟',
        hintFa: 'تفاوت تگ شماره‌دار و تگ نقطه‌ای را بررسی کنید.',
        codeLanguage: 'html',
        code: '<ol>\n  <li>نصب ویرایشگر</li>\n  <li>نوشتن کد</li>\n</ol>',
        options: [
          {
            label: 'یک لیست نقطه‌ای بدون شماره',
            misconceptionFa: 'لیست نقطه‌ای با <ul> ساخته می‌شود؛ <ol> شماره‌گذاری می‌کند.',
          },
          { label: 'یک لیست شماره‌دار (۱. نصب ویرایشگر، ۲. نوشتن کد)' },
          {
            label: 'دو پاراگراف کنار هم در یک خط',
            misconceptionFa: 'تگ‌های <li> در لیست زیر هم نمایش داده می‌شوند.',
          },
        ],
        correctIndex: 1,
        successExplanationFa: 'دقیق! <ol> یعنی Ordered List که به ترتیب ۱، ۲ و... می‌شمارد.',
        repairQuestionFa: 'کدام تگ لیست شماره‌دار می‌سازد؟',
        repairOptionsFa: ['<ul>', '<nav>', '<ol>'],
        repairCorrectIndex: 2,
        simplerExampleCode: '<ol>\n  <li>گام اول</li>\n</ol>',
      },
      {
        kind: 'fill_blank',
        id: 'ex_html4_med_fill',
        difficulty: 'medium',
        conceptId: 'concept_html_lists_semantic',
        conceptTitleFa: 'ساخت آیتم‌های لیست',
        promptFa: 'گام ۲ (متوسط): تگ مناسب برای تک‌تک آیتم‌های داخل <ul> چیست؟',
        hintFa: 'این تگ مخفف دو کلمه List Item است.',
        codeLanguage: 'html',
        beforeBlank: '<ul>\n  <',
        afterBlank: '>صفحه اصلی</li>\n</ul>',
        tokens: ['p', 'li', 'item', 'ol'],
        correctToken: 'li',
        tokenMisconceptions: {
          p: 'فرزند مستقیم <ul> باید <li> باشد، نه <p>.',
          item: 'تگی به نام <item> در HTML وجود ندارد.',
          ol: '<ol> تگ والد لیست شماره‌دار است، نه آیتم داخل لیست.',
        },
        successExplanationFa: 'عالی! هر ردیف لیست در HTML با <li> ساخته می‌شود.',
        repairQuestionFa: 'هر آیتم داخل <ul> در کدام تگ قرار می‌گیرد؟',
        repairOptionsFa: ['<li>', '<item>', '<span>'],
        repairCorrectIndex: 0,
        simplerExampleCode: '<ul>\n  <li>گزینه</li>\n</ul>',
      },
      {
        kind: 'order_lines',
        id: 'ex_html4_hard_order',
        difficulty: 'hard',
        conceptId: 'concept_html_lists_semantic',
        conceptTitleFa: 'ساختار منوی ناوبری معنایی',
        promptFa: 'گام ۳ (چالشی): خطوط را برای ساخت یک منوی ناوبری معنایی و استاندارد مرتب کنید:',
        hintFa: 'بخش ناوبری بیرون قرار می‌گیرد، لیست غیرترتیبی در میان آن و هر تگ به ترتیب معکوس بسته می‌شود.',
        codeLanguage: 'html',
        correctOrder: [
          '<nav>',
          '  <ul>',
          '    <li><a href="#home">خانه</a></li>',
          '  </ul>',
          '</nav>',
        ],
        initialScrambled: [
          '    <li><a href="#home">خانه</a></li>',
          '</nav>',
          '  <ul>',
          '<nav>',
          '  </ul>',
        ],
        orderMisconceptionFa:
          'ابتدا <nav> و درون آن <ul> باز می‌شوند، سپس <li> قرار می‌گیرد و اول </ul> و بعد </nav> بسته می‌شوند.',
        successExplanationFa: 'فوق‌العاده! این استاندارد طلایی ساخت منوی وب است.',
        repairQuestionFa: 'کدام تگ معنایی برای بخش منوی اصلی سایت طراحی شده است؟',
        repairOptionsFa: ['<footer>', '<nav>', '<aside>'],
        repairCorrectIndex: 1,
        simplerExampleCode: '<nav>\n  <ul><li>خانه</li></ul>\n</nav>',
      },
    ],
    questions: [
      {
        id: 'html_4_q1',
        questionFa: 'برای ساخت یک لیست شماره‌دار (ترتیبی) از کدام تگ استفاده می‌شود؟',
        optionsFa: ['<ul>', '<ol>', '<dl>', '<list>'],
        correctIndex: 1,
        explanationFa: 'تگ <ol> مخفف Ordered List (لیست مرتب) است و به صورت پیش‌فرض شماره‌گذاری می‌کند.',
        hintFa: 'کدام تگ به کلمه Ordered اشاره دارد؟',
      },
      {
        id: 'html_4_q2',
        questionFa: 'فرزندان مستقیم تگ‌های <ul> و <ol> باید کدام تگ باشند؟',
        optionsFa: ['<item>', '<p>', '<li>', '<span>'],
        correctIndex: 2,
        explanationFa: 'تگ <li> مخفف List Item است و هر ردیف لیست را تشکیل می‌دهد.',
        hintFa: 'دو حرف اول List Item.',
      },
      {
        id: 'html_4_q3',
        questionFa: 'کدام تگ معنایی برای منوی لینک‌های ناوبری سایت طراحی شده است؟',
        optionsFa: ['<menu-bar>', '<links>', '<aside>', '<nav>'],
        correctIndex: 3,
        explanationFa: 'تگ <nav> مخفف Navigation است و بخش ناوبری صفحه را مشخص می‌کند.',
        hintFa: 'مخفف کلمه Navigation.',
      },
      {
        id: 'html_4_q4',
        questionFa: 'تگ <footer> در HTML5 چه بخشی را مشخص می‌کند؟',
        optionsFa: [
          'بخش پایانی صفحه یا بخش (فوتر)',
          'عنوان تب مرورگر',
          'منوی اصلی بالای سایت',
          'جدول داده‌ها',
        ],
        correctIndex: 0,
        explanationFa: 'تگ <footer> بخش پایانی (فوتر) صفحه یا یک مقاله را مشخص می‌کند.',
        hintFa: 'مخالف <header> در پایین صفحه.',
      },
      {
        id: 'html_4_q5',
        questionFa: 'برای ساخت یک سطر جدید در جدول <table> از کدام تگ استفاده می‌کنیم؟',
        optionsFa: ['<tr>', '<td>', '<li>', '<row>'],
        correctIndex: 0,
        explanationFa: 'تگ <tr> مخفف Table Row است و هر ردیف جدول را می‌سازد.',
        hintFa: 'مخفف Table Row.',
      },
    ],
  },
  {
    id: 'html_lvl_5',
    regionId: 'html_island',
    orderIndex: 5,
    contentVersion: 3,
    difficulty: 'hard',
    unitNumber: 1,
    unitTitleFa: 'واحد ۱ · جزیره HTML',
    nodeType: 'milestone',
    prerequisiteLevelIds: ['html_lvl_4'],
    whyLearnFa:
      'تمام ورود کاربر (ثبت‌نام، لاگین، انتخاب گزینه) با فرم‌ها انجام می‌شود؛ این مرحله جمع‌بندی چالشی جزیره HTML است.',
    unlocksNextFa: 'دشت CSS (Box Model و Selectorها)',
    titleFa: 'فرم‌ها، انتخابگرها و دریافت ورودی کاربر',
    titleEn: 'Forms, Labels & Inputs',
    xpReward: 75,
    estimatedMinutes: 5,
    lesson: {
      titleFa: 'ساخت فرم استاندارد، نام‌گذاری فیلد و کنترل‌های ورودی',
      titleEn: 'Accessible HTML Forms',
      summaryFa:
        'فرم‌ها با <form> ساخته می‌شوند؛ هر فیلد با name نام‌گذاری می‌شود، با for/id به <label> وصل می‌شود و برای متن چندخطی <textarea> و منوی کشویی <select> داریم.',
      bodyFa:
        'برای دریافت ایمیل، رمز یا شماره از <input> با type مناسب (مثل email، password، tel، checkbox برای چندانتخابی یا radio برای تک‌انتخابی) استفاده می‌کنیم. ویژگی name نام کلیدی است که هنگام ارسال فرم به سرور فرستاده می‌شود (مثل name="email"). اتصال <label for="email"> به <input id="email"> باعث می‌شود با کلیک روی برچسب، فیلد فعال شود. برای پیام‌های طولانی از <textarea> و برای فهرست انتخاب از <select> به همراه <option> استفاده می‌کنیم. دکمه ارسال نیز <button type="submit"> است.',
      keyTakeawayFa:
        'ویژگی for در <label> باید دقیقاً برابر با id در <input> باشد و name برای ارسال داده به سرور لازم است.',
      codeLanguage: 'html',
      codeSnippet: `<form action="/api/subscribe" method="post">
  <label for="user-email">ایمیل شما:</label>
  <input
    id="user-email"
    name="email"
    type="email"
    placeholder="dev@example.com"
    required
  />
  <label for="track">مسیر:</label>
  <select id="track" name="track">
    <option value="web">طراحی وب</option>
    <option value="android">اندروید</option>
  </select>
  <button type="submit">عضویت در خبرنامه</button>
</form>`,
      commonMistakeTitleFa: 'اشتباه رایج: رها کردن <input> بدون <label> یا بدون name',
      commonMistakeExplainFa:
        'استفاده از placeholder به تنهایی جای <label> را نمی‌گیرد و بدون name داده فیلد در ارسال فرم گم می‌شود.',
      liveSandboxHtml: `<form style="font-family: Tahoma, sans-serif; direction: rtl; padding: 14px; background: #f8fafc; border-radius: 12px; display: grid; gap: 8px;">
  <label for="demo-email" style="font-size: 13px; font-weight: bold; color: #0f172a;">ایمیل شما:</label>
  <input id="demo-email" name="email" type="email" placeholder="you@codeland.ir" required style="padding: 8px; border: 1px solid #cbd5e1; border-radius: 8px;" />
  <button type="button" style="background: #0284c7; color: white; border: none; padding: 8px 12px; border-radius: 8px;">تست دکمه فرم</button>
</form>`,
    },
    interactiveExercises: [
      {
        kind: 'predict_output',
        id: 'ex_html5_easy_predict',
        difficulty: 'easy',
        conceptId: 'concept_html_forms',
        conceptTitleFa: 'اتصال برچسب و فیلد فرم',
        promptFa: 'گام ۱ (آسان): در این فرم، اگر کاربر روی متن «شماره موبایل» کلیک کند، چه اتفاقی می‌افتد؟',
        hintFa: 'رابطه بین ویژگی for در برچسب و ویژگی id در ورودی را بررسی کنید.',
        codeLanguage: 'html',
        code: '<form>\n  <label for="phone">شماره موبایل</label>\n  <input id="phone" name="phone" type="tel" required />\n  <button type="submit">ثبت</button>\n</form>',
        options: [
          {
            label: 'هیچ اتفاقی نمی‌افتد چون باید حتماً داخل کادر کلیک کرد',
            misconceptionFa: 'اتصال for و id باعث می‌شود کلیک روی label مستقیم فیلد input را فعال کند.',
          },
          { label: 'فیلد شماره موبایل فعال (Focus) می‌شود و آماده تایپ می‌گردد' },
          {
            label: 'فرم بلافاصله ارسال می‌شود',
            misconceptionFa: 'کلیک روی <label> فقط ورودی متصل را فعال می‌کند و فرم را ارسال نمی‌کند.',
          },
        ],
        correctIndex: 1,
        successExplanationFa: 'دقیقاً! اتصال for به id تجربه کاربری فرم را بسیار بهتر و دسترس‌پذیر می‌کند.',
        repairQuestionFa: 'کدام ویژگی باعث اجباری شدن پر کردن فیلد قبل از ارسال فرم می‌شود؟',
        repairOptionsFa: ['placeholder', 'for', 'required'],
        repairCorrectIndex: 2,
        simplerExampleCode: '<label for="email">ایمیل</label>\n<input id="email" type="email" required />',
      },
      {
        kind: 'find_bug',
        id: 'ex_html5_med_bug',
        difficulty: 'medium',
        conceptId: 'concept_html_forms',
        conceptTitleFa: 'پیدا کردن قطع بودن اتصال label و input',
        promptFa: 'گام ۲ (متوسط): در این فرم با کلیک روی برچسب «رمز عبور»، فیلد فعال نمی‌شود. روی خط مشکل‌دار کلیک کنید:',
        hintFa: 'مقدار ویژگی for در برچسب باید با شناسه یکتای فیلد ورودی یکی باشد.',
        codeLanguage: 'html',
        lines: [
          '<form>',
          '  <label for="user-pass">رمز عبور:</label>',
          '  <input id="password" name="password" type="password" required />',
          '  <button type="submit">ورود</button>',
          '</form>',
        ],
        bugLineIndex: 2,
        lineFeedbackFa: [
          'خط ۱ باز شدن فرم است.',
          'خط ۲ label به user-pass اشاره می‌کند.',
          'دقیقاً! id اینجا "password" است و با for="user-pass" تطابق ندارد.',
          'خط ۴ دکمه submit کاملاً درست است.',
          'خط ۵ بستن فرم است.',
        ],
        fixedLine: '  <input id="user-pass" name="password" type="password" required />',
        successExplanationFa: 'عالی! یکسان بودن for و id مشکل را کامل برطرف کرد.',
        repairQuestionFa: 'اگر <label for="city"> داشته باشیم، id در <input> چه باید باشد؟',
        repairOptionsFa: ['name="city"', 'id="city"', 'type="city"'],
        repairCorrectIndex: 1,
        simplerExampleCode: '<label for="city">شهر</label>\n<input id="city" name="city" />',
      },
      {
        kind: 'order_lines',
        id: 'ex_html5_hard_order',
        difficulty: 'hard',
        conceptId: 'concept_html_forms',
        conceptTitleFa: 'چیدمان کامل فرم استاندارد',
        promptFa: 'گام ۳ (چالشی): خطوط زیر را برای ساخت یک فرم ورود کامل از ابتدا تا انتها مرتب کنید:',
        hintFa: 'ابتدا ظرف فرم باز می‌شود، اجزای ورودی و دکمه ارسال درون آن قرار می‌گیرند و در پایان فرم بسته می‌شود.',
        codeLanguage: 'html',
        correctOrder: [
          '<form method="post">',
          '  <label for="email">ایمیل:</label>',
          '  <input id="email" name="email" type="email" required />',
          '  <button type="submit">ثبت</button>',
          '</form>',
        ],
        acceptableOrders: [
          [
            '<form method="post">',
            '  <input id="email" name="email" type="email" required />',
            '  <label for="email">ایمیل:</label>',
            '  <button type="submit">ثبت</button>',
            '</form>',
          ],
        ],
        orderMisconceptionFa:
          'اجزای فرم (برچسب، ورودی و دکمه ارسال) باید میان تگ باز <form> و بستن </form> قرار بگیرند.',
        initialScrambled: [
          '  <button type="submit">ثبت</button>',
          '  <input id="email" name="email" type="email" required />',
          '<form method="post">',
          '</form>',
          '  <label for="email">ایمیل:</label>',
        ],
        successExplanationFa: 'تبریک! کل جزیره HTML را از پایه تا فرم‌های استاندارد فتح کردید.',
        repairQuestionFa: 'نوع استاندارد دکمه ارسال فرم کدام است؟',
        repairOptionsFa: ['type="email"', 'type="reset"', 'type="submit"'],
        repairCorrectIndex: 2,
        simplerExampleCode: '<form>\n  <input name="email" required />\n  <button type="submit">ارسال</button>\n</form>',
      },
    ],
    questions: [
      {
        id: 'html_5_q1',
        questionFa: 'چگونه یک <label> را به <input> مربوطه متصل می‌کنیم؟',
        optionsFa: [
          'for برابر با id',
          'هر دو class یکسان داشته باشند',
          'label بعد از دکمه باشد',
          'نیازی به اتصال نیست',
        ],
        correctIndex: 0,
        explanationFa: 'تطابق for و id باعث اتصال معنایی و کلیک‌پذیر شدن برچسب می‌شود.',
        hintFa: 'دو ویژگی که پیوند بین برچسب و فیلد را برقرار می‌کنند.',
      },
      {
        id: 'html_5_q2',
        questionFa: 'ویژگی required روی یک فیلد <input> چه کاری انجام می‌دهد؟',
        optionsFa: [
          'مقدار فیلد را مخفی می‌کند',
          'خالی نبودن فیلد را اجباری می‌کند',
          'فیلد را غیرقابل ویرایش می‌کند',
          'فقط اعداد را می‌پذیرد',
        ],
        correctIndex: 1,
        explanationFa: 'ویژگی required اعتبارسنجی بومی مرورگر را فعال می‌کند تا فرم بدون پر شدن آن ارسال نشود.',
        hintFa: 'کلمه required به معنی «الزامی» است.',
      },
      {
        id: 'html_5_q3',
        questionFa: 'ویژگی name روی <input> چه نقشی در فرم دارد؟',
        optionsFa: [
          'رنگ کادر را تعیین می‌کند',
          'فونت فیلد را عوض می‌کند',
          'نام کلید داده هنگام ارسال به سرور را مشخص می‌کند',
          'فقط برای زیبایی کد است',
        ],
        correctIndex: 2,
        explanationFa: 'سرور مقدار تایپ‌شده کاربر را با کلیدِ مشخص‌شده در name دریافت می‌کند.',
        hintFa: 'بدون name سرور نمی‌داند هر مقدار متعلق به کدام فیلد است.',
      },
      {
        id: 'html_5_q4',
        questionFa: 'تفاوت placeholder با value در <input> چیست؟',
        optionsFa: [
          'value فقط در فرم‌های ثبت‌نام کار می‌کند',
          'placeholder همراه فرم ارسال می‌شود',
          'تفاوتی ندارند',
          'placeholder متن راهنماست اما value مقدار واقعی است',
        ],
        correctIndex: 3,
        explanationFa: 'متن placeholder صرفاً راهنمای بصری است و همراه فرم ارسال نمی‌شود.',
        hintFa: 'وقتی تایپ را شروع می‌کنید کدام متن ناپدید می‌شود؟',
      },
      {
        id: 'html_5_q5',
        questionFa: 'برای دریافت متن چندخطی (مثل دیدگاه کاربر) کدام تگ مناسب‌تر است؟',
        optionsFa: ['<textarea>', '<select>', '<input type="radio">', '<label>'],
        correctIndex: 0,
        explanationFa: 'تگ <textarea> کادر متنی چندخطی می‌سازد و <select> منوی کشویی است.',
        hintFa: 'ناحیه متنی چندخطی.',
      },
    ],
  },

  // =========================================================================
  // UNIT 2: CSS PLAINS (4 Levels: Easy -> Easy -> Medium -> Hard)
  // =========================================================================
  {
    id: 'css_lvl_1',
    regionId: 'css_plains',
    orderIndex: 1,
    contentVersion: 3,
    difficulty: 'easy',
    unitNumber: 2,
    unitTitleFa: 'واحد ۲ · دشت CSS',
    nodeType: 'lesson',
    prerequisiteLevelIds: ['html_lvl_5'],
    whyLearnFa:
      'هر المان HTML در CSS مثل یک جعبه است؛ دانستن اتصال فایل CSS، رنگ‌ها، واحدها و padding/margin پایه تمام طراحی‌های زیباست.',
    unlocksNextFa: 'تایپوگرافی، حالت hover و اولویت Selectorها',
    titleFa: 'اتصال CSS، Selectorها و Box Model',
    titleEn: 'Connecting CSS, Selectors & Box Model',
    xpReward: 60,
    estimatedMinutes: 4,
    lesson: {
      titleFa: 'جعبه جادویی CSS و نحوه اتصال به HTML',
      titleEn: 'Attaching CSS & The Box Model',
      summaryFa:
        'فایل CSS را با <link rel="stylesheet" href="style.css" /> به HTML وصل می‌کنیم و هر المان را با Box Model (Content، Padding، Border، Margin) فاصله‌گذاری می‌کنیم.',
      bodyFa:
        'بهترین راه اضافه کردن استایل به صفحه، فایل جداگانه CSS است که در <head> با تگ <link rel="stylesheet" href="styles.css" /> متصل می‌شود (البته تگ <style> برای نمونه کوچک هم کاربرد دارد). در CSS با Selectorهایی مثل نام تگ (p)، نقطه برای کلاس (.card) و هشتگ برای شناسه (#header) المان را انتخاب می‌کنیم. هر المان یک جعبه است: فاصله داخلی بین متن و لبه کادر را padding، حاشیه را border، گردی گوشه را border-radius و فاصله بیرونی بین کارت‌ها را margin می‌سازد. قرار دادن box-sizing: border-box جلوی بزرگ‌تر شدن ناخواسته عرض با padding را می‌گیرد.',
      keyTakeawayFa:
        'اتصال CSS با <link rel="stylesheet" /> انجام می‌شود؛ padding فاصله داخل کادر و margin فاصله بیرون آن است.',
      codeLanguage: 'css',
      codeSnippet: `.code-card {
  box-sizing: border-box;
  background-color: #1e293b;
  color: #f8fafc;
  padding: 16px 24px;
  margin-bottom: 16px;
  border: 1px solid #334155;
  border-radius: 12px;
}`,
      commonMistakeTitleFa: 'اشتباه رایج: جابه‌جا گرفتن padding و margin',
      commonMistakeExplainFa: 'اگر می‌خواهید دکمه خودش بزرگ‌تر شود از padding استفاده کنید، نه margin.',
      liveSandboxHtml: `<div style="font-family: Tahoma, sans-serif; direction: rtl; padding: 16px; background: #0f172a; border-radius: 12px; color: #f8fafc;">
  <div style="background: #1e293b; border: 2px solid #38bdf8; border-radius: 12px; padding: 16px; margin-bottom: 12px;">
    کارت اول — فاصله داخلی (padding) ۱۶ پیکسل
  </div>
  <div style="background: #1e293b; border: 1px solid #475569; border-radius: 12px; padding: 16px;">
    کارت دوم — با margin-bottom از بالایی فاصله گرفت!
  </div>
</div>`,
    },
    interactiveExercises: [
      {
        kind: 'predict_output',
        id: 'ex_css1_easy_predict',
        difficulty: 'easy',
        conceptId: 'concept_css_box_model',
        conceptTitleFa: 'تشخیص Padding و Margin',
        promptFa: 'گام ۱ (آسان): با افزودن padding: 20px روی یک دکمه آبی، چه تغییری دیده می‌شود؟',
        hintFa: 'فضای بین متن دکمه تا لبه رنگ آبی کادر چگونه تغییر می‌کند؟',
        codeLanguage: 'css',
        code: '.btn {\n  background: #0284c7;\n  color: white;\n  padding: 20px;\n}',
        options: [
          {
            label: 'دکمه فقط از دکمه‌های کناری فاصله می‌گیرد بدون تغییر اندازه خودش',
            misconceptionFa: 'ایجاد فاصله بیرون دکمه وظیفه margin است، نه padding.',
          },
          {
            label: 'فونت متن ۲۰ پیکسل می‌شود',
            misconceptionFa: 'اندازه فونت با font-size تنظیم می‌شود.',
          },
          { label: 'فاصله داخل دکمه بین متن و حاشیه آن بیشتر می‌شود و دکمه بزرگ‌تر دیده می‌شود' },
        ],
        correctIndex: 2,
        successExplanationFa: 'دقیقاً! padding فضای داخلی المان را باز می‌کند.',
        repairQuestionFa: 'کدام ویژگی فاصله بیرون یک کارت با کارت‌های مجاور را ایجاد می‌کند؟',
        repairOptionsFa: ['padding', 'margin', 'border-radius'],
        repairCorrectIndex: 1,
        simplerExampleCode: '.card {\n  padding: 16px;\n  margin: 12px;\n}',
      },
      {
        kind: 'fill_blank',
        id: 'ex_css1_med_fill',
        difficulty: 'medium',
        conceptId: 'concept_css_box_model',
        conceptTitleFa: 'گرد کردن گوشه کارت‌ها',
        promptFa: 'گام ۲ (متوسط): ویژگی درست برای گرد کردن گوشه‌های کارت را انتخاب کنید:',
        hintFa: 'ویژگی مربوط به انحنای حاشیه کادر را برگزینید.',
        codeLanguage: 'css',
        beforeBlank: '.card {\n  border: 1px solid #cbd5e1;\n  ',
        afterBlank: ': 16px;\n}',
        tokens: ['margin', 'box-sizing', 'border-radius', 'outline'],
        correctToken: 'border-radius',
        tokenMisconceptions: {
          margin: 'margin فاصله بیرونی می‌سازد و گوشه را گرد نمی‌کند.',
          'box-sizing': 'box-sizing نحوه محاسبه عرض را کنترل می‌کند.',
          outline: 'outline خط بیرونی دور المان می‌کشد.',
        },
        successExplanationFa: 'عالی! border-radius میزان انحنای گوشه‌ها را تعیین می‌کند.',
        repairQuestionFa: 'برای گرد کردن گوشه دکمه‌ها چه می‌نویسیم؟',
        repairOptionsFa: ['padding: 12px;', 'gap: 12px;', 'border-radius: 12px;'],
        repairCorrectIndex: 2,
        simplerExampleCode: '.pill-btn {\n  border-radius: 12px;\n}',
      },
      {
        kind: 'find_bug',
        id: 'ex_css1_hard_bug',
        difficulty: 'hard',
        conceptId: 'concept_css_box_model',
        conceptTitleFa: 'تشخیص خطای ترکیب Box Model و Selector',
        promptFa:
          'گام ۳ (چالشی): می‌خواهیم کارت <div class="alert-box"> استایل بگیرد و عرض کلی ۱۰۰٪ آن با padding از کادر بیرون نزند؛ یکی از خطوط کار را خراب کرده است. رویش کلیک کنید:',
        hintFa: 'نحوه انتخاب ویژگی class در CSS با شناسه یکتای HTML فرق دارد.',
        codeLanguage: 'css',
        lines: [
          '/* استایل پیام هشدار */',
          '#alert-box {',
          '  width: 100%;',
          '  box-sizing: border-box;',
          '  padding: 12px 16px;',
          '  border-radius: 8px;',
          '}',
        ],
        bugLineIndex: 1,
        lineFeedbackFa: [
          'خط ۱ فقط کامنت CSS است.',
          'دقیقاً! در HTML از class="alert-box" استفاده شده، اما علامت # برای id است؛ باید .alert-box بنویسید.',
          'خط ۳ عرض ۱۰۰٪ با border-box درست است.',
          'خط ۴ box-sizing: border-box کاملاً استاندارد است.',
          'خط ۵ padding صحیح است.',
          'خط ۶ border-radius صحیح است.',
          'خط ۷ بستن آکولاد است.',
        ],
        fixedLine: '.alert-box {',
        successExplanationFa: 'آفرین! تفاوت نقطه (.) برای کلاس و # برای id را دقیق تشخیص دادید.',
        repairQuestionFa: 'کدام علامت در CSS برای انتخاب class به کار می‌رود؟',
        repairOptionsFa: ['هشتگ (#)', 'نقطه (.)', 'علامت @'],
        repairCorrectIndex: 1,
        simplerExampleCode: '.alert-box {\n  padding: 12px;\n}',
      },
    ],
    questions: [
      {
        id: 'css_1_q1',
        questionFa: 'برای ایجاد فاصله بین محتوای متن و خط حاشیه (border) از چه ویژگی استفاده می‌کنیم؟',
        optionsFa: ['margin', 'padding', 'gap', 'outline'],
        correctIndex: 1,
        explanationFa: 'فاصله داخلی المان با padding تنظیم می‌شود.',
        hintFa: 'فاصله درون کادر المان را در نظر بگیرید.',
      },
      {
        id: 'css_1_q2',
        questionFa: 'ویژگی box-sizing: border-box چه مشکلی را حل می‌کند؟',
        optionsFa: [
          'رنگ پس‌زمینه را شفاف می‌کند',
          'فونت صفحه را تغییر می‌دهد',
          'padding و border را داخل width محاسبه می‌کند',
          'حاشیه‌ها را گرد می‌کند',
        ],
        correctIndex: 2,
        explanationFa: 'در حالت border-box عرض width شامل content، padding و border می‌شود.',
        hintFa: 'به محاسبه width کلی جعبه فکر کنید.',
      },
      {
        id: 'css_1_q3',
        questionFa: 'چگونه یک فایل CSS خارجی را به صفحه HTML متصل می‌کنیم؟',
        optionsFa: [
          '<link rel="stylesheet" href="style.css" />',
          '<script src="style.css"></script>',
          '<css href="style.css" />',
          '<a src="style.css"></a>',
        ],
        correctIndex: 0,
        explanationFa: 'تگ <link rel="stylesheet" href="..." /> در <head> فایل CSS را متصل می‌کند.',
        hintFa: 'تگ مخصوص پیوند استایل در <head>.',
      },
      {
        id: 'css_1_q4',
        questionFa: 'کدام ویژگی گوشه‌های یک کارت را گرد می‌کند؟',
        optionsFa: ['round-corners', 'box-round', 'edge-curve', 'border-radius'],
        correctIndex: 3,
        explanationFa: 'ویژگی border-radius میزان انحنای گوشه‌های کادر را مشخص می‌کند.',
        hintFa: 'ترکیب border و radius.',
      },
      {
        id: 'css_1_q5',
        questionFa: 'برای فاصله انداختن بین دو کارتِ هم‌جوار از بیرون، کدام ویژگی کاربرد دارد؟',
        optionsFa: ['margin', 'padding', 'letter-spacing', 'z-index'],
        correctIndex: 0,
        explanationFa: 'ویژگی margin فضای بیرونی اطراف المان را کنترل می‌کند.',
        hintFa: 'بیرونی = Margin.',
      },
    ],
  },
  {
    id: 'css_lvl_core',
    regionId: 'css_plains',
    orderIndex: 2,
    contentVersion: 3,
    difficulty: 'easy',
    unitNumber: 2,
    unitTitleFa: 'واحد ۲ · دشت CSS',
    nodeType: 'lesson',
    prerequisiteLevelIds: ['css_lvl_1'],
    whyLearnFa:
      'قبل از چیدمان Flexbox، باید واحدهای اندازه (px و rem)، تایپوگرافی، حالت :hover و اولویت دستورات (Specificity) را بشناسید.',
    unlocksNextFa: 'چیدمان منعطف با Flexbox',
    titleFa: 'رنگ، واحدها، تایپوگرافی و حالت hover',
    titleEn: 'Units, Typography, Hover & Specificity',
    xpReward: 65,
    estimatedMinutes: 4,
    lesson: {
      titleFa: 'واحدهای اندازه، تعامل hover و اولویت قوانین CSS',
      titleEn: 'CSS Units, Pseudo-classes & Specificity',
      summaryFa:
        'در CSS برای رنگ از Hex/RGB، برای اندازه فونت از rem، برای حالت شناور ماوس از :hover و برای چیدمان نمایشی از display و position استفاده می‌کنیم.',
      bodyFa:
        'علاوه بر px (اندازه ثابت)، واحد rem نسبت به اندازه فونت ریشه صفحه (معمولاً 16px) محاسبه می‌شود و برای طراحی دسترس‌پذیر عالی است. با ویژگی‌های font-size، line-height و font-weight خوانایی متن را تنظیم می‌کنیم. وقتی کاربر ماوس را روی دکمه می‌برد با شبه-کلاس :hover می‌توانیم رنگ را عوض کنیم. همچنین ترتیب اولویت قوانین (Specificity) اهمیت دارد: انتخابگر #id از .class و .class از نام تگ (مثل p) قوی‌تر است. با position: relative و absolute هم می‌توانیم برچسب کوچکی را گوشه یک کارت قرار دهیم.',
      keyTakeawayFa: 'واحد rem مقیاس‌پذیر است؛ :hover برای تعامل ماوس است؛ #id اولویت بالاتری از .class دارد.',
      codeLanguage: 'css',
      codeSnippet: `.cta-btn {
  font-size: 1rem;
  font-weight: 700;
  color: #ffffff;
  background: #0284c7;
  transition: background 0.2s;
}

.cta-btn:hover {
  background: #0369a1;
}`,
      commonMistakeTitleFa: 'اشتباه رایج: فاصله گذاشتن بین نام کلاس و :hover',
      commonMistakeExplainFa: 'نوشتن .btn :hover به اشتباه یعنی فرزندان داخل btn! شکل درست بدون فاصله است: .btn:hover.',
      liveSandboxHtml: `<style>
  .demo-btn {
    font-family: Tahoma, sans-serif;
    font-size: 15px;
    padding: 10px 18px;
    border-radius: 10px;
    border: none;
    background: #0284c7;
    color: white;
    cursor: pointer;
  }
  .demo-btn:hover {
    background: #059669;
  }
</style>
<div style="direction: rtl; padding: 14px;">
  <button class="demo-btn">ماوس را روی من ببر (hover)</button>
</div>`,
    },
    interactiveExercises: [
      {
        kind: 'predict_output',
        id: 'ex_csscore_easy_predict',
        difficulty: 'easy',
        conceptId: 'concept_css_box_model',
        conceptTitleFa: 'اولویت انتخابگرها (Specificity)',
        promptFa: 'گام ۱ (آسان): اگر عنصر <p id="intro" class="note"> هر دو قانون زیر را داشته باشد، رنگ متن چه می‌شود؟',
        hintFa: 'اولویت انتخابگر بر اساس id بیشتر از کلاس است.',
        codeLanguage: 'css',
        code: '.note { color: gray; }\n#intro { color: blue; }',
        options: [
          {
            label: 'خاکستری (gray)',
            misconceptionFa: 'کلاس (.note) اولویت کمتری نسبت به شناسه (#intro) دارد.',
          },
          { label: 'آبی (blue)' },
          {
            label: 'سیاه (پیش‌فرض مرورگر)',
            misconceptionFa: 'هر دو قانون معتبرند و قانون با اولویت بالاتر اعمال می‌شود.',
          },
        ],
        correctIndex: 1,
        successExplanationFa: 'دقیق! انتخابگر #id اولویت (Specificity) بالاتری نسبت به .class دارد.',
        repairQuestionFa: 'کدام انتخابگر بالاترین اولویت را در CSS دارد؟',
        repairOptionsFa: ['نام تگ (p)', 'کلاس (.note)', 'شناسه (#intro)'],
        repairCorrectIndex: 2,
        simplerExampleCode: '#title { color: navy; }\n.subtitle { color: slategray; }',
      },
      {
        kind: 'fill_blank',
        id: 'ex_csscore_med_fill',
        difficulty: 'medium',
        conceptId: 'concept_css_box_model',
        conceptTitleFa: 'ساخت افکت هنگام عبور ماوس',
        promptFa: 'گام ۲ (متوسط): می‌خواهیم فقط وقتی نشانگر ماوس روی دکمه می‌رود پس‌زمینه آن سبز شود. جای خالی را پر کنید:',
        hintFa: 'شبه-کلاس مخصوص قرار گرفتن اشاره‌گر روی المان.',
        codeLanguage: 'css',
        beforeBlank: '.buy-btn:',
        afterBlank: ' {\n  background: #059669;\n}',
        tokens: ['active', 'hover', 'click', 'focus'],
        correctToken: 'hover',
        tokenMisconceptions: {
          active: ':active لحظه کلیک کردن و پایین نگه داشتن دکمه است.',
          click: 'شبه-کلاس :click در CSS وجود ندارد.',
          focus: ':focus بیشتر برای فیلد فرم یا ناوبری با کیبورد است.',
        },
        successExplanationFa: 'آفرین! :hover پرکاربردترین شبه-کلاس برای بازخورد بصری ماوس است.',
        repairQuestionFa: 'کدام شبه-کلاس رنگ دکمه را هنگام عبور ماوس تغییر می‌دهد؟',
        repairOptionsFa: [':hover', ':click', ':mouse'],
        repairCorrectIndex: 0,
        simplerExampleCode: 'a:hover { text-decoration: underline; }',
      },
      {
        kind: 'find_bug',
        id: 'ex_csscore_hard_bug',
        difficulty: 'hard',
        conceptId: 'concept_css_box_model',
        conceptTitleFa: 'فاصله اشتباه قبل از :hover',
        promptFa: 'گام ۳ (چالشی): با وجود تعریف قانون دوم، هنگام رفتن ماوس روی خود کارت رنگ کادر تغییر نمی‌کند. خط مشکل‌دار را پیدا کنید:',
        hintFa: 'وجود فاصله پیش از دونقطه، معنا را به «فرزندان داخل کارت» تغییر می‌دهد.',
        codeLanguage: 'css',
        lines: [
          '.lesson-card {',
          '  border: 2px solid #cbd5e1;',
          '  padding: 16px;',
          '}',
          '.lesson-card :hover {',
          '  border-color: #0284c7;',
          '}',
        ],
        bugLineIndex: 4,
        lineFeedbackFa: [
          'خط ۱ تعریف کلاس درست است.',
          'خط ۲ border صحیح است.',
          'خط ۳ padding صحیح است.',
          'خط ۴ بستن بلاک اول است.',
          'دقیقاً! فاصله بین .lesson-card و :hover باعث می‌شود روی فرزندان اثر بگذارد نه خود کارت؛ باید .lesson-card:hover باشد.',
          'خط ۶ تغییر رنگ حاشیه درست است.',
          'خط ۷ بستن آکولاد است.',
        ],
        fixedLine: '.lesson-card:hover {',
        successExplanationFa: 'فوق‌العاده! این یکی از ظریف‌ترین باگ‌های CSS در پروژه‌های واقعی است.',
        repairQuestionFa: 'نوشتن .card :hover (با فاصله) چه تفاوتی با .card:hover دارد؟',
        repairOptionsFa: [
          'فرقی ندارند',
          'حالت با فاصله روی فرزندانِ داخل .card اعمال می‌شود',
          'فقط در موبایل کار می‌کند',
        ],
        repairCorrectIndex: 1,
        simplerExampleCode: '.card:hover { border-color: #0284c7; }',
      },
    ],
    questions: [
      {
        id: 'csscore_q1',
        questionFa: 'اگر اندازه فونت ریشه صفحه 16px باشد، مقدار 1.5rem برابر چند پیکسل است؟',
        optionsFa: ['15px', '24px', '16px', '32px'],
        correctIndex: 1,
        explanationFa: 'واحد 1rem برابر با 16px است؛ پس 1.5 برابر آن یعنی 24px.',
        hintFa: '۱.۵ را در ۱۶ ضرب کنید.',
      },
      {
        id: 'csscore_q2',
        questionFa: 'کدام شبه-کلاس برای استایل دادن به دکمه هنگام عبور ماوس کاربرد دارد؟',
        optionsFa: [':hover', ':over', ':pointer', ':tap'],
        correctIndex: 0,
        explanationFa: ':hover زمانی فعال می‌شود که نشانگر روی المان قرار می‌گیرد.',
        hintFa: 'شبه-کلاس استاندارد عبور ماوس.',
      },
      {
        id: 'csscore_q3',
        questionFa: 'در CSS کدام انتخابگر اولویت بالاتری دارد؟',
        optionsFa: ['انتخابگر تگ (p)', 'انتخابگر عمومی (*)', 'انتخابگر شناسه (#id)', 'انتخابگر کلاس (.box)'],
        correctIndex: 2,
        explanationFa: 'ترتیب قدرت: شناسه (#id) > کلاس (.class) > تگ (element).',
        hintFa: 'شناسه در صفحه یکتا است.',
      },
      {
        id: 'csscore_q4',
        questionFa: 'تفاوت display: none با visibility: hidden چیست؟',
        optionsFa: [
          'تفاوتی ندارند',
          'visibility: hidden عنصر را سریع‌تر حذف می‌کند',
          'هر دو فضا را نگه می‌دارند',
          'display: none فضای عنصر را هم از چیدمان حذف می‌کند',
        ],
        correctIndex: 3,
        explanationFa: 'در visibility: hidden جای خالی عنصر باقی می‌ماند ولی display: none آن را از جریان صفحه برمی‌دارد.',
        hintFa: 'یکی از آن‌ها فضای اشغال‌شده را آزاد می‌کند.',
      },
      {
        id: 'csscore_q5',
        questionFa: 'برای قرار دادن یک نشان (Badge) در گوشه کارت والد، والد و فرزند معمولاً چه position می‌گیرند؟',
        optionsFa: [
          'والد relative و فرزند absolute',
          'هر دو static',
          'والد fixed و فرزند relative',
          'هر دو sticky',
        ],
        correctIndex: 0,
        explanationFa: 'قرار دادن position: relative روی والد مرجع مختصات فرزندِ absolute می‌شود.',
        hintFa: 'فرزند نسبت به والد نسبی سنجیده می‌شود.',
      },
    ],
  },
  {
    id: 'css_lvl_2',
    regionId: 'css_plains',
    orderIndex: 3,
    contentVersion: 3,
    difficulty: 'medium',
    unitNumber: 2,
    unitTitleFa: 'واحد ۲ · دشت CSS',
    nodeType: 'lesson',
    prerequisiteLevelIds: ['css_lvl_core'],
    whyLearnFa:
      'با دانستن Box Model حالا با Flexbox می‌توانید دکمه‌ها و کارت‌ها را در یک ردیف یا ستون، تراز وسط و هماهنگ با صفحات فارسی (RTL) بچینید.',
    unlocksNextFa: 'طراحی واکنش‌گرا با CSS Grid و Media Query',
    titleFa: 'چیدمان منعطف با Flexbox و RTL',
    titleEn: 'Flexbox Layout & RTL Alignment',
    xpReward: 70,
    estimatedMinutes: 5,
    lesson: {
      titleFa: 'تراز افقی و عمودی، flex-direction و رفتار RTL',
      titleEn: 'Mastering Flexbox Row, Column & RTL',
      summaryFa:
        'با display: flex روی والد، فرزندان با جهت پیش‌فرض row (و در صفحات dir="rtl" از راست به چپ) کنار هم قرار می‌گیرند و با flex-direction: column ستونی می‌شوند.',
      bodyFa:
        'در چیدمان مدرن وب، به‌جای float از Flexbox استفاده می‌کنیم. ویژگی display: flex باید روی کانتینر والد نوشته شود. جهت پیش‌فرض آن row (افقی) است و در صفحات فارسی (dir="rtl") محور افقی به شکل خودکار از راست به چپ شروع می‌شود! اگر بخواهید آیتم‌ها زیر هم قرار بگیرند از flex-direction: column استفاده می‌کنید. سپس justify-content تراز محور اصلی (مثل center یا space-between)، align-items تراز محور عمودی و gap فاصله مساوی بین آیتم‌ها را ایجاد می‌کند.',
      keyTakeawayFa:
        'دستورات Flexbox روی کانتینر والد نوشته می‌شوند؛ flex-direction جهت چیدمان (row یا column) را تعیین می‌کند.',
      codeLanguage: 'css',
      codeSnippet: `.toolbar {
  display: flex;
  flex-direction: row;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
}`,
      commonMistakeTitleFa: 'اشتباه رایج: نوشتن align-item بدون حرف s یا گذاشتن flex روی فرزند',
      commonMistakeExplainFa:
        'نام دقیق ویژگی align-items (به صورت جمع) است و display: flex باید روی والد گذاشته شود.',
      liveSandboxHtml: `<style>
  .toolbar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
    padding: 14px;
    background: #0f172a;
    color: #fff;
    border-radius: 12px;
    font-family: Tahoma, sans-serif;
    direction: rtl;
  }
  .btn {
    background: #0284c7;
    color: white;
    padding: 6px 12px;
    border-radius: 8px;
    font-size: 13px;
  }
</style>
<div class="toolbar">
  <strong>سرزمین کد</strong>
  <span class="btn">شروع تمرین</span>
</div>`,
    },
    interactiveExercises: [
      {
        kind: 'predict_output',
        id: 'ex_css2_easy_predict',
        difficulty: 'easy',
        conceptId: 'concept_css_flexbox',
        conceptTitleFa: 'رفتار پیش‌فرض Flexbox',
        promptFa: 'گام ۱ (آسان): با کد زیر، دکمه‌های داخل .actions چطور چیده می‌شوند؟',
        hintFa: 'جهت پیش‌فرض Flexbox زمانی که flex-direction مشخص نشود چگونه است؟',
        codeLanguage: 'css',
        code: '.actions {\n  display: flex;\n  justify-content: center;\n  gap: 16px;\n}',
        options: [
          {
            label: 'در یک ستون زیر هم و چسبیده به کنار',
            misconceptionFa: 'چیدمان ستونی فقط وقتی رخ می‌دهد که flex-direction: column بنویسید.',
          },
          { label: 'در یک ردیف کنار هم، وسط‌چین و با ۱۶ پیکسل فاصله' },
          {
            label: 'در دو سر راست و چپ صفحه',
            misconceptionFa: 'این حالت با space-between ایجاد می‌شود نه center.',
          },
        ],
        correctIndex: 1,
        successExplanationFa: 'کاملاً درست! افقی، وسط‌چین و با فاصله ۱۶ پیکسلی.',
        repairQuestionFa: 'کدام مقدار items را در وسط محور افقی می‌چیند؟',
        repairOptionsFa: ['column', '16px', 'center'],
        repairCorrectIndex: 2,
        simplerExampleCode: '.row {\n  display: flex;\n  justify-content: center;\n}',
      },
      {
        kind: 'find_bug',
        id: 'ex_css2_med_bug',
        difficulty: 'medium',
        conceptId: 'concept_css_flexbox',
        conceptTitleFa: 'یافتن خطای املایی align-items',
        promptFa: 'گام ۲ (متوسط): یک خط از کد زیر به دلیل املای نادرست کار نمی‌کند. رویش کلیک کنید:',
        hintFa: 'به مفرد یا جمع بودن نام ویژگی تراز عمودی در CSS دقت کنید.',
        codeLanguage: 'css',
        lines: [
          '.card-header {',
          '  display: flex;',
          '  align-item: center;',
          '  gap: 8px;',
          '}',
        ],
        bugLineIndex: 2,
        lineFeedbackFa: [
          'خط ۱ انتخاب کلاس صحیح است.',
          'خط ۲ display: flex صحیح است.',
          'دقیقاً! نام صحیح در CSS برابر align-items (با s جمع) است.',
          'خط ۴ gap: 8px استاندارد است.',
          'خط ۵ بستن آکولاد است.',
        ],
        fixedLine: '  align-items: center;',
        successExplanationFa: 'آفرین! align-items تراز عمودی را درست می‌کند.',
        repairQuestionFa: 'نام صحیح خاصیت تراز عمودی در Flexbox چیست؟',
        repairOptionsFa: ['align-items', 'align-item', 'vertical-align'],
        repairCorrectIndex: 0,
        simplerExampleCode: '.box {\n  display: flex;\n  align-items: center;\n}',
      },
      {
        kind: 'fill_blank',
        id: 'ex_css2_hard_fill',
        difficulty: 'hard',
        conceptId: 'concept_css_flexbox',
        conceptTitleFa: 'ایجاد فاصله بین دو سر ردیف',
        promptFa: 'گام ۳ (چالشی): می‌خواهیم لوگو در یک سمت نوار و دکمه ورود در سمت مقابل باشد. مقدار مناسب را انتخاب کنید:',
        hintFa: 'مقداری را برگزینید که تمام فضای خالی را میان اولین و آخرین فرزند پخش کند.',
        codeLanguage: 'css',
        beforeBlank: '.navbar {\n  display: flex;\n  justify-content: ',
        afterBlank: ';\n  align-items: center;\n}',
        tokens: ['center', 'gap', 'space-between', 'row'],
        correctToken: 'space-between',
        tokenMisconceptions: {
          center: 'center هر دو را به وسط می‌آورد و به دو سر نوار نمی‌فرستد.',
          gap: 'gap نام یک ویژگی جداست نه مقدار justify-content.',
          row: 'row مقدار flex-direction است.',
        },
        successExplanationFa: 'عالی! space-between تمام فضای خالی را بین اولین و آخرین المان پخش می‌کند.',
        repairQuestionFa: 'کدام مقدار عناصر را در دو انتهای کانتینر قرار می‌دهد؟',
        repairOptionsFa: ['flex-start', 'space-between', 'stretch'],
        repairCorrectIndex: 1,
        simplerExampleCode: '.navbar {\n  display: flex;\n  justify-content: space-between;\n}',
      },
    ],
    questions: [
      {
        id: 'css_2_q1',
        questionFa: 'دستور display: flex باید روی کدام المان نوشته شود؟',
        optionsFa: [
          'فقط روی تگ <body>',
          'روی تگ والد (کانتینر)',
          'روی تک‌تک فرزندان داخل ردیف',
          'فقط روی تگ‌های <span>',
        ],
        correctIndex: 1,
        explanationFa: 'Flexbox روی کانتینر والد فعال می‌شود تا فرزندان مستقیم آن را مدیریت کند.',
        hintFa: 'والد کنترل فرزندان را بر عهده دارد.',
      },
      {
        id: 'css_2_q2',
        questionFa: 'کدام ویژگی فاصله منظم فقط بین کارت‌های داخل یک Flexbox می‌اندازد؟',
        optionsFa: ['padding', 'text-indent', 'gap', 'z-index'],
        correctIndex: 2,
        explanationFa: 'ویژگی gap فاصله بین ردیف‌ها و ستون‌های Flex/Grid را ایجاد می‌کند.',
        hintFa: 'یک کلمه کوتاه برای فاصله میانی.',
      },
      {
        id: 'css_2_q3',
        questionFa: 'در یک صفحه فارسی با dir="rtl" چیدمان پیش‌فرض display: flex از کدام سمت آغاز می‌شود؟',
        optionsFa: ['از راست به چپ', 'از چپ به راست', 'از وسط صفحه', 'عمودی از پایین به بالا'],
        correctIndex: 0,
        explanationFa: 'محور اصلی flex-direction: row از جهت نوشتار سند (در فارسی RTL) پیروی می‌کند.',
        hintFa: 'Flexbox جهت صفحه (RTL) را رعایت می‌کند.',
      },
      {
        id: 'css_2_q4',
        questionFa: 'اگر بخواهیم فرزندان Flexbox به‌جای کنار هم، زیر هم قرار بگیرند چه می‌نویسیم؟',
        optionsFa: ['flex-wrap: none;', 'align-items: down;', 'gap: column;', 'flex-direction: column;'],
        correctIndex: 3,
        explanationFa: 'مقدار column در flex-direction محور اصلی را عمودی می‌کند.',
        hintFa: 'ویژگی تعیین جهت محور در Flexbox.',
      },
      {
        id: 'css_2_q5',
        questionFa: 'مقدار justify-content: space-between چه تاثیری دارد؟',
        optionsFa: [
          'اولین و آخرین آیتم را به دو سر کانتینر می‌فرستد',
          'همه آیتم‌ها را مخفی می‌کند',
          'عرض آیتم‌ها را صفر می‌کند',
          'رنگ پس‌زمینه را تغییر می‌دهد',
        ],
        correctIndex: 0,
        explanationFa: 'space-between رایج‌ترین روش چیدمان نوار بالایی (Navbar) است.',
        hintFa: 'فضای خالی را بین آیتم‌ها پخش می‌کند.',
      },
    ],
  },
  {
    id: 'css_lvl_3',
    regionId: 'css_plains',
    orderIndex: 4,
    contentVersion: 3,
    difficulty: 'hard',
    unitNumber: 2,
    unitTitleFa: 'واحد ۲ · دشت CSS',
    nodeType: 'milestone',
    prerequisiteLevelIds: ['css_lvl_2'],
    whyLearnFa:
      'وقتی می‌خواهید گالری کارت‌ها در موبایل ۱ ستونه و در لپ‌تاپ چندستونه شود، CSS Grid واکنش‌گرا به همراه @media بهترین ابزار است.',
    unlocksNextFa: 'کوه‌های JavaScript (متغیرها و شرط‌ها)',
    titleFa: 'شبکه واکنش‌گرا با CSS Grid و Media Query',
    titleEn: 'Responsive Grids & Media Queries',
    xpReward: 85,
    estimatedMinutes: 5,
    lesson: {
      titleFa: 'گرید واکنش‌گرا با auto-fit، minmax و @media',
      titleEn: 'True Responsive Design with Grid & @media',
      summaryFa:
        'با repeat(auto-fit, minmax(220px, 1fr)) ستون‌ها خودکار با عرض صفحه تطبیق می‌یابند و با @media می‌توانیم قوانین ویژه موبایل یا تبلت بنویسیم.',
      bodyFa:
        'نوشتن repeat(3, 1fr) همیشه ۳ ستون ثابت می‌سازد و در گوشی باریک کارت‌ها له می‌شوند! برای واکنش‌گرا شدن واقعی دو راه حرفه‌ای داریم: روش اول نوشتن grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)) است که به مرورگر می‌گوید «تا جایی که جا هست ستون‌های حداقل ۲۲۰ پیکسلی بچین و فضای اضافه را با 1fr تقسیم کن». روش دوم استفاده از @media (max-width: 640px) { ... } است تا در صفحه‌های کوچک تعداد ستون‌ها یا اندازه فونت را تغییر دهید. در سندهای فارسی RTL ستون اول Grid هم به‌طور خودکار از سمت راست شروع می‌شود.',
      keyTakeawayFa:
        'برای گرید واقعاً واکنش‌گرا از repeat(auto-fit, minmax(...)) یا @media استفاده کنید نه تعداد ستون ثابت.',
      codeLanguage: 'css',
      codeSnippet: `.course-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 16px;
}

@media (max-width: 640px) {
  .course-grid {
    gap: 10px;
  }
}`,
      commonMistakeTitleFa: 'اشتباه رایج: ثابت نگه داشتن تعداد ستون در موبایل با repeat(3, 1fr)',
      commonMistakeExplainFa:
        'واحد 1fr فقط فضای باقی‌مانده را تقسیم می‌کند؛ بدون auto-fit و minmax یا @media گرید در موبایل تک‌ستونه نمی‌شود.',
      liveSandboxHtml: `<style>
  .grid-demo {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(110px, 1fr));
    gap: 10px;
    direction: rtl;
    font-family: Tahoma, sans-serif;
  }
  .cell {
    background: #0284c7;
    color: white;
    padding: 12px;
    border-radius: 10px;
    text-align: center;
    font-size: 13px;
  }
</style>
<div class="grid-demo">
  <div class="cell">کارت ۱</div>
  <div class="cell">کارت ۲</div>
  <div class="cell">کارت ۳</div>
</div>`,
    },
    interactiveExercises: [
      {
        kind: 'predict_output',
        id: 'ex_css3_easy_predict',
        difficulty: 'easy',
        conceptId: 'concept_css_responsive_grid',
        conceptTitleFa: 'درک واحد fr در Grid',
        promptFa: 'گام ۱ (آسان): دستور grid-template-columns: 1fr 1fr; چه چیدمانی می‌سازد؟',
        hintFa: 'تعداد مقادیر جلوی grid-template-columns تعداد ستون‌ها را تعیین می‌کند.',
        codeLanguage: 'css',
        code: '.cards {\n  display: grid;\n  grid-template-columns: 1fr 1fr;\n  gap: 12px;\n}',
        options: [
          {
            label: 'دو ردیف بدون ستون',
            misconceptionFa: 'grid-template-columns ستون‌ها را تعریف می‌کند، نه ردیف‌ها را.',
          },
          { label: 'دو ستون با عرض مساوی در هر ردیف' },
          {
            label: 'ستون اول یک پیکسل و ستون دوم تمام صفحه',
            misconceptionFa: 'fr مخفف Fraction (سهم نسبی) است، نه پیکسل.',
          },
        ],
        correctIndex: 1,
        successExplanationFa: 'دقیق! هر 1fr یک سهم برابر از عرض کل می‌گیرد.',
        repairQuestionFa: 'واحد 1fr در CSS Grid به چه معناست؟',
        repairOptionsFa: ['یک فریم ویدئو', 'یک سهم از فضای در دسترس', 'یک فونت پیش‌فرض'],
        repairCorrectIndex: 1,
        simplerExampleCode: '.two-col {\n  display: grid;\n  grid-template-columns: 1fr 1fr;\n}',
      },
      {
        kind: 'fill_blank',
        id: 'ex_css3_med_fill',
        difficulty: 'medium',
        conceptId: 'concept_css_responsive_grid',
        conceptTitleFa: 'واکنش‌گرا کردن گرید بدون Media Query',
        promptFa: 'گام ۲ (متوسط): می‌خواهیم گرید خودکار ستون‌های حداقل ۲۲۰ پیکسلی بچیند و در موبایل بشکند. جای خالی را پر کنید:',
        hintFa: 'کلیدواژه‌ای که به گرید اجازه می‌دهد تعداد ستون‌ها را متناسب با عرض ظرف تنظیم کند.',
        codeLanguage: 'css',
        beforeBlank: '.gallery {\n  display: grid;\n  grid-template-columns: repeat(',
        afterBlank: ', minmax(220px, 1fr));\n  gap: 16px;\n}',
        tokens: ['3', 'auto-fit', 'column', 'wrap'],
        correctToken: 'auto-fit',
        tokenMisconceptions: {
          '3': 'عدد ۳ تعداد ستون‌ها را ثابت می‌کند و در گوشی کارت‌ها فشرده می‌شوند.',
          column: 'column کلیدواژه معتبری در repeat نیست.',
          wrap: 'wrap مربوط به flex-wrap در Flexbox است.',
        },
        successExplanationFa: 'عالی! repeat(auto-fit, minmax(220px, 1fr)) گرید را کاملاً واکنش‌گرا می‌کند.',
        repairQuestionFa: 'کدام ترکیب گرید را بدون @media در موبایل تک‌ستونه می‌کند؟',
        repairOptionsFa: ['repeat(3, 1fr)', 'repeat(auto-fit, minmax(220px, 1fr))', 'grid-auto: 1px'],
        repairCorrectIndex: 1,
        simplerExampleCode: 'grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));',
      },
      {
        kind: 'order_lines',
        id: 'ex_css3_hard_order',
        difficulty: 'hard',
        conceptId: 'concept_css_responsive_grid',
        conceptTitleFa: 'ساخت کامل یک کلاس Grid استاندارد',
        promptFa: 'گام ۳ (چالشی): خطوط را برای تعریف یک گرید واکنش‌گرا مرتب کنید:',
        hintFa: 'ابتدا انتخابگر کلاس را باز کنید، ویژگی‌های چیدمان گرید را درون آکولاد بچینید و بلاک را ببندید.',
        codeLanguage: 'css',
        correctOrder: [
          '.dashboard-grid {',
          '  display: grid;',
          '  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));',
          '  gap: 16px;',
          '}',
        ],
        acceptableOrders: [
          [
            '.dashboard-grid {',
            '  display: grid;',
            '  gap: 16px;',
            '  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));',
            '}',
          ],
          [
            '.dashboard-grid {',
            '  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));',
            '  display: grid;',
            '  gap: 16px;',
            '}',
          ],
          [
            '.dashboard-grid {',
            '  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));',
            '  gap: 16px;',
            '  display: grid;',
            '}',
          ],
          [
            '.dashboard-grid {',
            '  gap: 16px;',
            '  display: grid;',
            '  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));',
            '}',
          ],
          [
            '.dashboard-grid {',
            '  gap: 16px;',
            '  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));',
            '  display: grid;',
            '}',
          ],
        ],
        orderMisconceptionFa:
          'در CSS ابتدا نام انتخابگر همراه با { می‌آید، همه ویژگی‌ها درون آن قرار می‌گیرند و آکولاد } پایان بلاک است.',
        initialScrambled: [
          '  gap: 16px;',
          '  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));',
          '.dashboard-grid {',
          '}',
          '  display: grid;',
        ],
        successExplanationFa: 'فوق‌العاده! تمام دشت CSS را با موفقیت فتح کردید.',
        repairQuestionFa: 'برای فعال‌سازی CSS Grid از چه دستوری استفاده می‌کنیم؟',
        repairOptionsFa: ['display: columns;', 'grid: true;', 'display: grid;'],
        repairCorrectIndex: 2,
        simplerExampleCode: '.grid {\n  display: grid;\n  gap: 16px;\n}',
      },
    ],
    questions: [
      {
        id: 'css_3_q1',
        questionFa: 'ویژگی display: grid برای چه نوع چیدمانی ایده‌آل است؟',
        optionsFa: [
          'فقط تغییر رنگ متن',
          'چیدمان دو بعدی سطر و ستون هم‌زمان',
          'فقط وسط‌چین کردن یک آیکون',
          'انیمیشن دکمه',
        ],
        correctIndex: 1,
        explanationFa: 'CSS Grid برای طراحی شبکه‌های دو بعدی (ردیف و ستون) ساخته شده است.',
        hintFa: 'تفاوت Grid (شبکه) با یک خط ساده.',
      },
      {
        id: 'css_3_q2',
        questionFa: 'دستور @media (max-width: 640px) چه زمانی اجرا می‌شود؟',
        optionsFa: [
          'وقتی عرض صفحه ۶۴۰ پیکسل یا کمتر (مثل موبایل) باشد',
          'فقط در مانیتورهای بزرگ',
          'هنگام چاپ صفحه روی کاغذ',
          'فقط در مرورگر سافاری',
        ],
        correctIndex: 0,
        explanationFa: 'Media Query اجازه می‌دهد استایل‌های مخصوص نمایشگرهای کوچک را جداگانه تعریف کنیم.',
        hintFa: 'max-width حداکثر عرض صفحه را شرط می‌گذارد.',
      },
      {
        id: 'css_3_q3',
        questionFa: 'کدام ویژگی فاصله بین خانه‌های شبکه Grid را تعیین می‌کند؟',
        optionsFa: ['padding-grid', 'col-space', 'gap', 'border'],
        correctIndex: 2,
        explanationFa: 'ویژگی gap هم در Flexbox و هم در CSS Grid فاصله بین فرزندان را تنظیم می‌کند.',
        hintFa: 'همان ویژگی پرکاربرد Flexbox!',
      },
      {
        id: 'css_3_q4',
        questionFa: 'واحد fr در CSS Grid مخفف چیست؟',
        optionsFa: ['Frame Rate', 'Font Ratio', 'Fixed Row', 'Fraction (سهم نسبی از فضای آزاد)'],
        correctIndex: 3,
        explanationFa: 'واحد fr بر اساس فضای در دسترس باقی‌مانده محاسبه می‌شود.',
        hintFa: 'به معنی کسر یا سهم.',
      },
      {
        id: 'css_3_q5',
        questionFa: 'چه زمانی Flexbox بهتر از Grid است؟',
        optionsFa: [
          'چیدمان در یک راستا (ردیف یا ستون)',
          'طراحی شبکه ۵ ستونه با ردیف‌های متعدد',
          'هرگز از Flexbox استفاده نمی‌شود',
          'فقط برای فایل‌های HTML بدون CSS',
        ],
        correctIndex: 0,
        explanationFa: 'Flexbox برای تراز یک‌بعدی و Grid برای شبکه‌های دو بعدی بهترین انتخاب هستند.',
        hintFa: 'یک‌بعدی = Flexbox.',
      },
    ],
  },

  // =========================================================================
  // UNIT 3: JAVASCRIPT MOUNTAINS (4 Levels: Easy -> Easy -> Medium -> Hard)
  // =========================================================================
  {
    id: 'js_lvl_1',
    regionId: 'js_mountains',
    orderIndex: 1,
    contentVersion: 3,
    difficulty: 'easy',
    unitNumber: 3,
    unitTitleFa: 'واحد ۳ · کوه‌های JavaScript',
    nodeType: 'lesson',
    prerequisiteLevelIds: ['css_lvl_3'],
    whyLearnFa:
      'اولین قدم برنامه‌نویسی ذخیره کردن داده‌ها، ساخت رشته‌های پویا و نوشتن شرط‌های منطقی (if / else و && / ||) است.',
    unlocksNextFa: 'آرایه‌ها، آبجکت‌ها و حلقه‌ها',
    titleFa: 'متغیرها، Template Literal و شرط‌های منطقی',
    titleEn: 'Variables, Strings & Logic in JS',
    xpReward: 65,
    estimatedMinutes: 5,
    lesson: {
      titleFa: 'ذخیره اطلاعات با const/let و منطق if/else',
      titleEn: 'Safe Variables & Boolean Logic',
      summaryFa:
        'با const و let متغیر می‌سازیم، با backtick (`سلام ${name}`) متن پویا می‌نویسیم و با if/else، && (و) و || (یا) تصمیم می‌گیریم.',
      bodyFa:
        'در جاوااسکریپت مدرن دیگر سراغ var نمی‌رویم. همیشه با const شروع کنید؛ فقط اگر قرار است مقدار متغیر در ادامه تغییر کند از let استفاده کنید. داده‌ها می‌توانند رشته متنی (String)، عدد (Number) یا منطقی (Boolean مثل true/false) باشند. برای چسباندن متغیر درون متن از علامت backtick (`) و ${...} استفاده می‌کنیم (Template Literal) که بسیار خواناتر از جمع رشته‌هاست. برای تصمیم‌گیری هم از if و else به همراه عملگرهای منطقی && (هر دو شرط درست باشد) و || (حداقل یکی درست باشد) استفاده می‌کنیم.',
      keyTakeawayFa: 'اول const بنویسید؛ فقط وقتی مقدار تغییر می‌کند سراغ let بروید و برای متن پویا از `${...}` استفاده کنید.',
      codeLanguage: 'javascript',
      codeSnippet: `const appTitle = "سرزمین کد";
let score = 20;
score = score + 10;
const hasHearts = true;
if (score >= 30 && hasHearts) {
  console.log(\`\${appTitle}: امتیاز شما \${score} شد!\`);
} else {
  console.log("ادامه بده!");
}`,
      commonMistakeTitleFa: 'اشتباه رایج: تلاش برای تغییر مقدار متغیر const',
      commonMistakeExplainFa:
        'اگر متغیری را با const بسازید و بعد بخواهید با = مقدار جدید بدهید، جاوااسکریپت TypeError می‌دهد.',
    },
    interactiveExercises: [
      {
        kind: 'predict_output',
        id: 'ex_js1_easy_predict',
        difficulty: 'easy',
        conceptId: 'concept_js_variables',
        conceptTitleFa: 'به‌روزرسانی متغیر let',
        promptFa: 'گام ۱ (آسان): خروجی دستور console.log در کد زیر چه متنی خواهد بود؟',
        hintFa: 'متغیر xp با let ساخته شده و سپس درون Template Literal چاپ می‌شود.',
        codeLanguage: 'javascript',
        code: 'let xp = 10;\nxp = xp + 40;\nconsole.log(`XP: ${xp}`);',
        options: [
          {
            label: 'XP: 10',
            misconceptionFa: 'خط دوم مقدار xp را از ۱۰ به ۵۰ تغییر داده است.',
          },
          { label: 'XP: 50', isCode: true },
          {
            label: 'TypeError (خطا)',
            misconceptionFa: 'تغییر مقدار فقط برای const خطا می‌دهد، نه let.',
          },
        ],
        correctIndex: 1,
        successExplanationFa: 'دقیقاً! چون از let استفاده شد، مقدار xp به ۵۰ آپدیت می‌شود.',
        repairQuestionFa: 'اگر بخواهیم متغیری در طول برنامه تغییر کند از چه کلیدواژه‌ای استفاده می‌کنیم؟',
        repairOptionsFa: ['const', 'function', 'let'],
        repairCorrectIndex: 2,
        simplerExampleCode: 'let level = 1;\nlevel = 2;',
      },
      {
        kind: 'find_bug',
        id: 'ex_js1_med_bug',
        difficulty: 'medium',
        conceptId: 'concept_js_variables',
        conceptTitleFa: 'خطای بازنویسی const',
        promptFa:
          'گام ۲ (متوسط): خط سوم به دلیل تعریف نادرست در یکی از خط‌های بالا باعث خطای TypeError می‌شود. روی خطی که تعریف متغیر را اشتباه انجام داده کلیک کنید:',
        hintFa: 'متغیری که قرار است بعداً مقدار جدید بگیرد با چه کلیدواژه‌ای تعریف شده است؟',
        codeLanguage: 'javascript',
        lines: [
          'const userName = "مریم";',
          'const streak = 3;',
          'streak = 4;',
          'console.log(userName, streak);',
        ],
        bugLineIndex: 1,
        lineFeedbackFa: [
          'خط ۱ تعریف ثابت userName چون تغییر نمی‌کند کاملاً درست است.',
          'دقیقاً! چون در خط ۳ مقدار streak تغییر می‌کند، خط ۲ باید با let تعریف شود.',
          'این خط فقط سعی می‌کند streak را آپدیت کند؛ ریشه مشکل تعریف const در خط ۲ است.',
          'خط ۴ فقط چاپ است.',
        ],
        fixedLine: 'let streak = 3;',
        successExplanationFa: 'عالی! هر مقداری که بعداً تغییر می‌کند باید با let تعریف شود.',
        repairQuestionFa: 'چرا اجرای streak = 4 خطای TypeError داد؟',
        repairOptionsFa: ['چون عدد ۴ غیرمجاز است', 'چون streak با const تعریف شده بود', 'چون semicolon ندارد'],
        repairCorrectIndex: 1,
        simplerExampleCode: 'let streak = 3;\nstreak = 4;',
      },
      {
        kind: 'fill_blank',
        id: 'ex_js1_hard_fill',
        difficulty: 'hard',
        conceptId: 'concept_js_variables',
        conceptTitleFa: 'ترکیب شرط‌های منطقی با && و ||',
        promptFa:
          'گام ۳ (چالشی): می‌خواهیم جایزه فقط وقتی فعال شود که هم استریک کاربر حداقل ۳ روز باشد و هم تمرین امروز را حل کرده باشد. عملگر صحیح را بگذارید:',
        hintFa: 'کدام عملگر منطقی بررسی می‌کند که هر دو شرط هم‌زمان برقرار باشند؟',
        codeLanguage: 'javascript',
        beforeBlank: 'const streak = 5;\nconst solvedToday = true;\nconst getsBonus = streak >= 3 ',
        afterBlank: ' solvedToday;',
        tokens: ['||', '&&', '===', '=>'],
        correctToken: '&&',
        tokenMisconceptions: {
          '||': 'عملگر || یعنی «یا»؛ یعنی اگر یکی هم غلط بود قبول می‌کرد.',
          '===': '=== برابری دو مقدار را می‌سنجد نه ترکیب دو شرط.',
          '=>': '=> برای تعریف تابع فلشی است.',
        },
        successExplanationFa: 'دقیق! && (AND منطقی) فقط زمانی true می‌شود که هر دو شرط درست باشند.',
        repairQuestionFa: 'نتیجه true && false در JavaScript چیست؟',
        repairOptionsFa: ['false', 'true', 'undefined'],
        repairCorrectIndex: 0,
        simplerExampleCode: 'const canPass = score >= 60 && finished;',
      },
    ],
    questions: [
      {
        id: 'js_1_q1',
        questionFa: 'تفاوت اصلی const و let در JavaScript چیست؟',
        optionsFa: [
          'const فقط برای اعداد است',
          'let فقط در سافاری کار می‌کند',
          'const قابل بازنویسی با = نیست ولی let هست',
          'هیچ تفاوتی ندارند',
        ],
        correctIndex: 2,
        explanationFa: 'const از بازنویسی مرجع متغیر جلوگیری می‌کند و کد را ایمن‌تر می‌سازد.',
        hintFa: 'کلمه Constant به معنی ثابت است.',
      },
      {
        id: 'js_1_q2',
        questionFa: 'مقدار true یا false به چه نوع داده‌ای تعلق دارد؟',
        optionsFa: ['Boolean', 'String', 'Number', 'Array'],
        correctIndex: 0,
        explanationFa: 'داده‌های منطقی درست/غلط از نوع Boolean هستند.',
        hintFa: 'نام نوع داده دوحالتی در منطق کامپیوتر.',
      },
      {
        id: 'js_1_q3',
        questionFa: 'خروجی typeof "42" در JavaScript چیست؟',
        optionsFa: ['"number"', '"boolean"', '"undefined"', '"string"'],
        correctIndex: 3,
        explanationFa: 'چون عدد ۴۲ داخل گیومه "" نوشته شده، به عنوان رشته (String) شناخته می‌شود.',
        hintFa: 'به علامت نقل‌قول دور 42 دقت کنید.',
      },
      {
        id: 'js_1_q4',
        questionFa: 'حاصل عبارت true || false چیست؟',
        optionsFa: ['false', 'true', 'null', 'خطا'],
        correctIndex: 1,
        explanationFa: 'در عملگر || (یا) کافی است حداقل یکی از دو طرف true باشد تا نتیجه true شود.',
        hintFa: 'یا منطقی (OR).',
      },
      {
        id: 'js_1_q5',
        questionFa: 'برای قرار دادن متغیر داخل رشته با `...` (Template Literal) از چه سینتکسی استفاده می‌کنیم؟',
        optionsFa: ['${name}', '#{name}', '@name', '[[name]]'],
        correctIndex: 0,
        explanationFa: 'در رشته‌های backtick (`) با ${...} مقدار متغیر درون متن قرار می‌گیرد.',
        hintFa: 'علامت دلار به همراه آکولاد.',
      },
    ],
  },
  {
    id: 'js_lvl_arrays',
    regionId: 'js_mountains',
    orderIndex: 2,
    contentVersion: 3,
    difficulty: 'easy',
    unitNumber: 3,
    unitTitleFa: 'واحد ۳ · کوه‌های JavaScript',
    nodeType: 'lesson',
    prerequisiteLevelIds: ['js_lvl_1'],
    whyLearnFa:
      'پیش از متدهای پیشرفته، باید نحوه ساخت لیست‌ها (Array)، اشیا (Object)، استخراج مقادیر (Destructuring) و چرخش با حلقه را بشناسید.',
    unlocksNextFa: 'توابع فلشی، Ternary و رویدادهای DOM',
    titleFa: 'آرایه‌ها، آبجکت‌ها، Destructuring و حلقه‌ها',
    titleEn: 'Arrays, Objects, Loops & Destructuring',
    xpReward: 70,
    estimatedMinutes: 5,
    lesson: {
      titleFa: 'کار با لیست‌ها و آبجکت‌ها در جاوااسکریپت',
      titleEn: 'Arrays, Objects & Loops',
      summaryFa:
        'آرایه [...] فهرست مرتب داده‌هاست (با .length برای تعداد)، آبجکت {...} جفت کلید-مقدار نگه می‌دارد، و حلقه for...of روی اعضا می‌چرخد.',
      bodyFa:
        'آرایه (Array) مجموعه‌ای مرتب است که اندیس اولین عضو آن همیشه از ۰ شروع می‌شود: scores[0]. با scores.length تعداد اعضا را می‌گیرید. آبجکت (Object) اطلاعات یک موجودیت را با کلیدهای نام‌دار نگه می‌دارد؛ مثل const user = { name: "سارا", xp: 120 }. با Destructuring می‌توانیم مستقیم بنویسیم const { name, xp } = user تا هر دو متغیر سریع استخراج شوند. برای پیمایش اعضای آرایه نیز حلقه ساده for (const item of items) یا حلقه کلاسیک for بسیار پرکاربرد است.',
      keyTakeawayFa:
        'اندیس آرایه از ۰ شروع می‌شود، .length طول آرایه است و با { prop } از آبجکت مقدار استخراج می‌کنیم.',
      codeLanguage: 'javascript',
      codeSnippet: `const tags = ["html", "css", "js"];
console.log(tags.length); // 3

const learner = { name: "نیما", xp: 80 };
const { name, xp } = learner;

for (const tag of tags) {
  console.log(name, tag, xp);
}`,
      commonMistakeTitleFa: 'اشتباه رایج: شروع اندیس آرایه از ۱ یا گذاشتن پرانتز بعد از length',
      commonMistakeExplainFa:
        'اولین عضو آرایه همیشه index 0 است و length یک ویژگی است نه متد (پس .length بدون () می‌نویسیم).',
    },
    interactiveExercises: [
      {
        kind: 'predict_output',
        id: 'ex_jsarr_easy_predict',
        difficulty: 'easy',
        conceptId: 'concept_js_arrays_methods',
        conceptTitleFa: 'اندیس‌گذاری و طول آرایه',
        promptFa: 'گام ۱ (آسان): خروجی کد زیر چه خواهد بود؟',
        hintFa: 'شمارش اندیس در آرایه‌ها از صفر شروع می‌شود.',
        codeLanguage: 'javascript',
        code: 'const skills = ["HTML", "CSS", "JS"];\nconsole.log(skills[1]);',
        options: [
          {
            label: 'HTML',
            misconceptionFa: 'HTML در خانه اندیس ۰ قرار دارد.',
          },
          {
            label: '3',
            misconceptionFa: 'برای گرفتن تعداد اعضا باید از .length استفاده کرد.',
          },
          { label: 'CSS', isCode: true },
        ],
        correctIndex: 2,
        successExplanationFa: 'دقیق! اندیس ۰ برابر HTML و اندیس ۱ برابر CSS است.',
        repairQuestionFa: 'اندیس اولین عضو یک آرایه در JavaScript چند است؟',
        repairOptionsFa: ['1', '0', '-1'],
        repairCorrectIndex: 1,
        simplerExampleCode: 'const arr = ["A", "B"];\n// arr[0] === "A"',
      },
      {
        kind: 'fill_blank',
        id: 'ex_jsarr_med_fill',
        difficulty: 'medium',
        conceptId: 'concept_js_arrays_methods',
        conceptTitleFa: 'استخراج ویژگی از آبجکت (Destructuring)',
        promptFa: 'گام ۲ (متوسط): با استفاده از Object Destructuring مقدار xp را از آبجکت user استخراج کنید:',
        hintFa: 'برای استخراج ویژگی آبجکت از همان شکل آکولاد سمت چپ مساوی استفاده کنید.',
        codeLanguage: 'javascript',
        beforeBlank: 'const user = { name: "آوا", xp: 150 };\nconst ',
        afterBlank: ' = user;\nconsole.log(xp);',
        tokens: ['[xp]', '{ xp }', '(xp)', 'user.xp'],
        correctToken: '{ xp }',
        tokenMisconceptions: {
          '[xp]': 'کروشه برای Destructuring آرایه است، نه آبجکت.',
          '(xp)': 'پرانتز سینتکس معتبری در سمت چپ انتساب نیست.',
          'user.xp': 'نقطه در سمت چپ تعریف متغیر با const خطای نحوی می‌دهد.',
        },
        successExplanationFa: 'عالی! const { xp } = user ویژگی xp را مستقیم به متغیر تبدیل می‌کند.',
        repairQuestionFa: 'کدام علامت برای Destructuring یک Object به کار می‌رود؟',
        repairOptionsFa: ['{ }', '[ ]', '< >'],
        repairCorrectIndex: 0,
        simplerExampleCode: 'const { title } = { title: "درس ۱" };',
      },
      {
        kind: 'find_bug',
        id: 'ex_jsarr_hard_bug',
        difficulty: 'hard',
        conceptId: 'concept_js_arrays_methods',
        conceptTitleFa: 'فراخوانی اشتباه .length به شکل تابع',
        promptFa: 'گام ۳ (چالشی): این تابع هنگام اجرا خطای TypeError: ... is not a function می‌دهد. روی خط مشکل‌دار کلیک کنید:',
        hintFa: 'ویژگی تعداد اعضای آرایه متد نیست که با پرانتز صدا زده شود.',
        codeLanguage: 'javascript',
        lines: [
          'const levels = ["easy", "medium", "hard"];',
          'let count = 0;',
          'count = levels.length();',
          'console.log(count);',
        ],
        bugLineIndex: 2,
        lineFeedbackFa: [
          'خط ۱ تعریف آرایه کاملاً درست است.',
          'خط ۲ تعریف متغیر let count درست است.',
          'دقیقاً! length یک property است نه تابع؛ باید بنویسید levels.length بدون پرانتز.',
          'خط ۴ دستور چاپ درست است.',
        ],
        fixedLine: 'count = levels.length;',
        successExplanationFa: 'فوق‌العاده! تشخیص تفاوت property (بدون پرانتز) و method (با پرانتز) بسیار مهم است.',
        repairQuestionFa: 'چگونه طول آرایه items را می‌گیریم؟',
        repairOptionsFa: ['items.length()', 'items.length', 'items.size'],
        repairCorrectIndex: 1,
        simplerExampleCode: 'const count = ["a", "b"].length;',
      },
    ],
    questions: [
      {
        id: 'jsarr_q1',
        questionFa: 'برای گرفتن تعداد اعضای یک آرایه از کدام ویژگی استفاده می‌کنیم؟',
        optionsFa: ['arr.size()', 'arr.length', 'arr.count()', 'arr.total'],
        correctIndex: 1,
        explanationFa: 'ویژگی .length بدون پرانتز تعداد عناصر آرایه را برمی‌گرداند.',
        hintFa: 'یک ویژگی بدون پرانتز.',
      },
      {
        id: 'jsarr_q2',
        questionFa: 'حاصل [10, 20, 30][0] چیست؟',
        optionsFa: ['10', '20', '30', 'undefined'],
        correctIndex: 0,
        explanationFa: 'اندیس ۰ اولین عنصر آرایه یعنی ۱۰ است.',
        hintFa: 'اولین خانه آرایه.',
      },
      {
        id: 'jsarr_q3',
        questionFa: 'کدام حلقه برای پیمایش مستقیم اعضای یک آرایه در JS بسیار خوانا و استاندارد است؟',
        optionsFa: ['for (item in arr)', 'loop (arr)', 'for (const item of arr)', 'each (arr)'],
        correctIndex: 2,
        explanationFa: 'حلقه for...of روی مقادیر آرایه پیمایش می‌کند.',
        hintFa: 'کلمه کلیدی of برای پیمایش مقادیر.',
      },
      {
        id: 'jsarr_q4',
        questionFa: 'خروجی const { title } = { title: "کد", xp: 50 }; چه مقدار در title می‌ریزد؟',
        optionsFa: ['50', '{ title: "کد" }', 'undefined', '"کد"'],
        correctIndex: 3,
        explanationFa: 'Destructuring مقدار ویژگی هم‌نامِ داخل آبجکت را در متغیر می‌گذارد.',
        hintFa: 'مقدار ویژگی title در آبجکت.',
      },
      {
        id: 'jsarr_q5',
        questionFa: 'چطور می‌توان به ویژگی xp از آبجکت user دسترسی پیدا کرد؟',
        optionsFa: ['user.xp', 'user->xp', 'user::xp', 'user(xp)'],
        correctIndex: 0,
        explanationFa: 'در JS دسترسی به ویژگی‌های آبجکت با عملگر نقطه (.) انجام می‌شود.',
        hintFa: 'عملگر نقطه.',
      },
    ],
  },
  {
    id: 'js_lvl_2',
    regionId: 'js_mountains',
    orderIndex: 3,
    contentVersion: 3,
    difficulty: 'medium',
    unitNumber: 3,
    unitTitleFa: 'واحد ۳ · کوه‌های JavaScript',
    nodeType: 'lesson',
    prerequisiteLevelIds: ['js_lvl_arrays'],
    whyLearnFa:
      'با توابع معمولی و فلشی، عملگر سه‌تایی (Ternary) و رویدادهای DOM، منطق تمیز می‌نویسید و صفحه را به کلیک کاربر واکنش‌گرا می‌کنید.',
    unlocksNextFa: 'پردازش آرایه‌ها با map و filter',
    titleFa: 'توابع فلشی، عملگر سه‌تایی و رویدادهای DOM',
    titleEn: 'Functions, Ternary & DOM Events',
    xpReward: 75,
    estimatedMinutes: 5,
    lesson: {
      titleFa: 'ساخت توابع تمیز، Ternary و اتصال به دکمه‌های صفحه',
      titleEn: 'Functions, Ternary & DOM Events',
      summaryFa:
        'توابع را با function یا Arrow Function (=>) می‌نویسیم، شرط تک‌خطی را با ? : (Ternary) خلاصه می‌کنیم و با addEventListener به کلیک DOM واکنش می‌دهیم.',
      bodyFa:
        'در جاوااسکریپت علاوه بر declaration سنتی function add(a, b) { return a + b; }، از Arrow Function یعنی (a, b) => ... استفاده می‌کنیم. اگر تابع فلشی را در یک خط بدون آکولاد بنویسید مقدار را خودکار برمی‌گرداند؛ اما اگر از {} استفاده کنید حتماً باید return بنویسید. برای مقایسه همیشه از === (برابری با بررسی نوع) به جای == استفاده کنید. برای شرط کوتاه و انتساب سریع، عملگر سه‌تایی (Ternary) یعنی condition ? valIfTrue : valIfFalse بسیار کاربردی است. در مرورگر هم با document.querySelector("#btn") دکمه را پیدا و با addEventListener("click", ...) رویداد کلیک را مدیریت می‌کنیم.',
      keyTakeawayFa:
        'در بدنه {} حتماً return بنویسید، با === مقایسه کنید و برای شرط تک‌خطی از ? : بهره ببرید.',
      codeLanguage: 'javascript',
      codeSnippet: `const addXp = (current, bonus) => current + bonus;
const statusLabel = (score) => (score >= 60 ? "قبول" : "تلاش دوباره");

const btn = document.querySelector("#start-btn");
btn?.addEventListener("click", () => {
  console.log(statusLabel(addXp(50, 20)));
});`,
      commonMistakeTitleFa: 'اشتباه رایج: فراموش کردن return داخل آکولاد {}',
      commonMistakeExplainFa: 'نوشتن (x) => { x * 2 } بدون کلمه return همیشه undefined برمی‌گرداند.',
    },
    interactiveExercises: [
      {
        kind: 'predict_output',
        id: 'ex_js2_easy_predict',
        difficulty: 'easy',
        conceptId: 'concept_js_functions',
        conceptTitleFa: 'خروجی تابع فلشی تک‌خطی',
        promptFa: 'گام ۱ (آسان): نتیجه اجرای کد JavaScript زیر چیست؟',
        hintFa: 'تابع فلشی تک‌خطی بدون آکولاد مقدار عبارت سمت راست را برمی‌گرداند.',
        codeLanguage: 'javascript',
        code: 'const double = (x) => x * 2;\nconsole.log(double(5));',
        options: [
          {
            label: '5',
            misconceptionFa: 'تابع عدد ۵ را در ۲ ضرب کرده است.',
          },
          {
            label: 'undefined',
            misconceptionFa: 'چون آکولاد {} ندارد، حاصل x * 2 خودکار برگردانده می‌شود.',
          },
          { label: '10', isCode: true },
        ],
        correctIndex: 2,
        successExplanationFa: 'عالی! عبارت تک‌خطی بدون {} مقدار را مستقیم return می‌کند.',
        repairQuestionFa: 'کدام تعریف Arrow Function ورودی را در ۳ ضرب می‌کند؟',
        repairOptionsFa: ['(n) => { n * 3 }', '(n) => n * 3', 'const n => 3'],
        repairCorrectIndex: 1,
        simplerExampleCode: 'const triple = (n) => n * 3;',
      },
      {
        kind: 'find_bug',
        id: 'ex_js2_med_bug',
        difficulty: 'medium',
        conceptId: 'concept_js_functions',
        conceptTitleFa: 'فراموشی return در بدنه آکولاد',
        promptFa: 'گام ۲ (متوسط): این تابع همیشه undefined برمی‌گرداند. روی خط مشکل‌دار کلیک کنید:',
        hintFa: 'وقتی بدنه تابع داخل {} است، خروجی خودکار برگردانده نمی‌شود.',
        codeLanguage: 'javascript',
        lines: [
          'const calcTotal = (xp, bonus) => {',
          '  xp + bonus;',
          '};',
          'console.log(calcTotal(20, 10));',
        ],
        bugLineIndex: 1,
        lineFeedbackFa: [
          'خط ۱ تعریف تابع صحیح است.',
          'دقیقاً! در خط ۲ کلمه return جا افتاده و باید return xp + bonus; باشد.',
          'خط ۳ بستن آکولاد است.',
          'خط ۴ فراخوانی تابع است.',
        ],
        fixedLine: '  return xp + bonus;',
        successExplanationFa: 'دقیق! با نوشتن return داخل {} تابع مقدار ۳۰ را برمی‌گرداند.',
        repairQuestionFa: 'چرا calcTotal مقدار undefined برگرداند؟',
        repairOptionsFa: ['علامت + اشتباه است', 'از const استفاده شده بود', 'کلمه return جا افتاده بود'],
        repairCorrectIndex: 2,
        simplerExampleCode: 'const sum = (a, b) => {\n  return a + b;\n};',
      },
      {
        kind: 'fill_blank',
        id: 'ex_js2_hard_fill',
        difficulty: 'hard',
        conceptId: 'concept_js_functions',
        conceptTitleFa: 'مقایسه دقیق (Strict Equality)',
        promptFa: 'گام ۳ (چالشی): برای بررسی اینکه سطح کاربر دقیقاً برابر با عدد 5 است (هم مقدار و هم نوع)، جای خالی را پر کنید:',
        hintFa: 'عملگری که هم برابری مقدار و هم یکسان بودن نوع داده را بررسی می‌کند.',
        codeLanguage: 'javascript',
        beforeBlank: 'const isLevelFive = (lvl) => lvl ',
        afterBlank: ' 5;',
        tokens: ['=', '===', '=>', '!=='],
        correctToken: '===',
        tokenMisconceptions: {
          '=': 'تک مساوی (=) برای انتساب مقدار است، نه مقایسه.',
          '=>': '=> برای ساخت تابع فلشی است.',
          '!==': '!== نابرابری را بررسی می‌کند.',
        },
        successExplanationFa: 'فوق‌العاده! === همیشه امن‌ترین راه مقایسه در JavaScript است.',
        repairQuestionFa: 'کدام عملگر هم مقدار و هم نوع داده را مقایسه می‌کند؟',
        repairOptionsFa: ['===', '=', '=='],
        repairCorrectIndex: 0,
        simplerExampleCode: 'if (score === 100) {\n  console.log("عالی!");\n}',
      },
    ],
    questions: [
      {
        id: 'js_2_q1',
        questionFa: 'خروجی تابع const fn = (a) => { a + 1 }; هنگام اجرای fn(4) چیست؟',
        optionsFa: ['5', 'undefined', '4', 'خطای نحوی'],
        correctIndex: 1,
        explanationFa: 'چون از آکولاد {} بدون return استفاده شده، تابع undefined برمی‌گرداند.',
        hintFa: 'آیا کلمه return نوشته شده است؟',
      },
      {
        id: 'js_2_q2',
        questionFa: 'عملگر === چه تفاوتی با == دارد؟',
        optionsFa: [
          '=== هم مقدار و هم نوع داده را بررسی می‌کند',
          '== جدیدتر است',
          '=== فقط برای رشته‌هاست',
          'تفاوتی ندارند',
        ],
        correctIndex: 0,
        explanationFa: '=== جلوی تبدیل‌های عجیب و باگ‌آفرین نوع داده در JS را می‌گیرد.',
        hintFa: 'Strict Equality در برابر Loose Equality.',
      },
      {
        id: 'js_2_q3',
        questionFa: 'در عبارت شرطی score >= 60 ? "قبول" : "مردود" اگر score برابر 75 باشد نتیجه چیست؟',
        optionsFa: ['"مردود"', '75', '"قبول"', 'true'],
        correctIndex: 2,
        explanationFa: 'چون شرط 75 >= 60 درست (true) است، مقدار بعد از علامت سوال برمی‌گردد.',
        hintFa: 'عملگر سه‌تایی Ternary.',
      },
      {
        id: 'js_2_q4',
        questionFa: 'کدام ساختار برای تابع فلشی تک‌خطی صحیح است؟',
        optionsFa: [
          'const f = (x) -> x + 1;',
          'function f => x + 1;',
          'const f(x) = x + 1;',
          'const f = (x) => x + 1;',
        ],
        correctIndex: 3,
        explanationFa: 'در جاوااسکریپت از علامت => (Fat Arrow) استفاده می‌شود.',
        hintFa: 'علامت مساوی به همراه بزرگ‌تر.',
      },
      {
        id: 'js_2_q5',
        questionFa: 'برای گوش دادن به کلیک کاربر روی یک دکمه DOM در JS از کدام متد استفاده می‌کنیم؟',
        optionsFa: ['onPress()', 'addEventListener("click", fn)', 'listenClick()', 'bindEvent()'],
        correctIndex: 1,
        explanationFa: 'متد addEventListener رویدادهای مرورگر مثل click یا input را مدیریت می‌کند.',
        hintFa: 'نام متد به معنی «افزودن شنونده رویداد» است.',
      },
    ],
  },
  {
    id: 'js_lvl_3',
    regionId: 'js_mountains',
    orderIndex: 4,
    contentVersion: 3,
    difficulty: 'hard',
    unitNumber: 3,
    unitTitleFa: 'واحد ۳ · کوه‌های JavaScript',
    nodeType: 'milestone',
    prerequisiteLevelIds: ['js_lvl_2'],
    whyLearnFa:
      'در هر اپ واقعی (مثل لیست درس‌ها یا کاربران) باید آرایه‌ها را بدون تغییر اصل لیست با filter و map فیلتر و تبدیل کنید.',
    unlocksNextFa: 'جنگل React (کامپوننت‌ها و JSX)',
    titleFa: 'پردازش آرایه‌ها با map و filter',
    titleEn: 'Array Methods: map & filter',
    xpReward: 90,
    estimatedMinutes: 5,
    lesson: {
      titleFa: 'تبدیل و فیلتر کردن لیست‌ها بدون حلقه پیچیده',
      titleEn: 'Functional Array Processing',
      summaryFa:
        'متد filter آیتم‌های واجد شرط را نگه می‌دارد و map هر آیتم را به مقدار جدیدی تبدیل می‌کند بدون اینکه آرایه اصلی را تغییر دهد.',
      bodyFa:
        'در جاوااسکریپت مدرن و React به جای تغییر دادن آرایه اصلی (Mutate)، از متدهای غیرمخرب مثل filter و map استفاده می‌کنیم. متد filter یک آرایه جدید (با طول مساوی یا کوچک‌تر از اصل، قابل بررسی با .length) شامل عناصری که شرط true برگردانده‌اند می‌سازد. متد map یک آرایه هم‌طول می‌سازد که در آن تک‌تک عناصر به شکل جدیدی تبدیل شده‌اند. می‌توانیم این دو متد را پشت سر هم زنجیره (Chain) کنیم.',
      keyTakeawayFa: 'filter برای انتخاب زیرمجموعه و map برای تبدیل تک‌تک اعضا است.',
      codeLanguage: 'javascript',
      codeSnippet: `const scores = [40, 85, 95];
const passed = scores.filter((s) => s >= 60); // [85, 95] (passed.length === 2)
const doubled = passed.map((s) => s * 2);    // [170, 190]`,
      commonMistakeTitleFa: 'اشتباه رایج: اشتباه گرفتن map و filter',
      commonMistakeExplainFa:
        'اگر شرط بگذارید داخل map، به جای حذف آیتم‌ها آرایه‌ای از true و false می‌گیرید! برای حذف باید filter بزنید.',
    },
    interactiveExercises: [
      {
        kind: 'predict_output',
        id: 'ex_js3_easy_predict',
        difficulty: 'easy',
        conceptId: 'concept_js_arrays_methods',
        conceptTitleFa: 'خروجی آرایه با map',
        promptFa: 'گام ۱ (آسان): خروجی کد زیر چیست؟',
        hintFa: 'متد map عملیات داخلش را روی تک‌تک اعضای آرایه اجرا می‌کند.',
        codeLanguage: 'javascript',
        code: 'const nums = [1, 2, 3];\nconst res = nums.map((n) => n * 10);\nconsole.log(res);',
        options: [
          {
            label: '[1, 2, 3]',
            misconceptionFa: 'map آرایه جدیدی از نتایج ضرب در ۱۰ می‌سازد.',
          },
          { label: '[10, 20, 30]', isCode: true },
          {
            label: '60',
            misconceptionFa: 'map آرایه برمی‌گرداند، نه مجموع عددی.',
          },
        ],
        correctIndex: 1,
        successExplanationFa: 'دقیقاً! هر عضو در ۱۰ ضرب شد و آرایه [10, 20, 30] ساخته شد.',
        repairQuestionFa: 'کدام متد برای تبدیل هر عضو آرایه به مقدار جدید کاربرد دارد؟',
        repairOptionsFa: ['filter', 'push', 'map'],
        repairCorrectIndex: 2,
        simplerExampleCode: '[2, 4].map((x) => x + 1); // [3, 5]',
      },
      {
        kind: 'fill_blank',
        id: 'ex_js3_med_fill',
        difficulty: 'medium',
        conceptId: 'concept_js_arrays_methods',
        conceptTitleFa: 'انتخاب متد فیلتر کردن',
        promptFa: 'گام ۲ (متوسط): می‌خواهیم فقط امتیازهای بالای ۵۰ را نگه داریم. نام متد صحیح را انتخاب کنید:',
        hintFa: 'برای غربال کردن لیست بر اساس شرط از کدام متد استفاده می‌شود؟',
        codeLanguage: 'javascript',
        beforeBlank: 'const topScores = [30, 70, 90].',
        afterBlank: '((s) => s > 50);',
        tokens: ['map', 'filter', 'pop', 'join'],
        correctToken: 'filter',
        tokenMisconceptions: {
          map: 'map آرایه [false, true, true] می‌سازد و عددها را نگه نمی‌دارد!',
          pop: 'pop فقط آخرین عضو آرایه را حذف می‌کند.',
          join: 'join اعضای آرایه را به یک رشته متنی تبدیل می‌کند.',
        },
        successExplanationFa: 'آفرین! filter فقط آیتم‌هایی را نگه می‌دارد که شرط برایشان true باشد.',
        repairQuestionFa: 'نتیجه [10, 80].filter((x) => x > 50) چیست؟',
        repairOptionsFa: ['[80]', '[false, true]', '80'],
        repairCorrectIndex: 0,
        simplerExampleCode: '[10, 80].filter((x) => x > 50);',
      },
      {
        kind: 'order_lines',
        id: 'ex_js3_hard_order',
        difficulty: 'hard',
        conceptId: 'concept_js_arrays_methods',
        conceptTitleFa: 'زنجیره پردازش داده (Filter سپس Map)',
        promptFa: 'گام ۳ (چالشی): خطوط را طوری بچینید که اول لیست امتیازها تعریف شود، سپس قبول‌شده‌ها فیلتر شوند، به درصد تبدیل شوند و چاپ شوند:',
        hintFa: 'به وابستگی متغیرها دقت کنید: هر متغیر پیش از استفاده در خط بعدی باید ساخته شده باشد.',
        codeLanguage: 'javascript',
        correctOrder: [
          'const raw = [40, 80, 100];',
          'const passed = raw.filter((s) => s >= 60);',
          'const labels = passed.map((s) => `${s}%`);',
          'console.log(labels);',
        ],
        orderMisconceptionFa:
          'هر متغیر باید پیش از استفاده تعریف شود: ابتدا raw، سپس passed از روی raw، بعد labels از روی passed و در آخر چاپ.',
        initialScrambled: [
          'const labels = passed.map((s) => `${s}%`);',
          'console.log(labels);',
          'const raw = [40, 80, 100];',
          'const passed = raw.filter((s) => s >= 60);',
        ],
        successExplanationFa: 'فوق‌العاده! تمام مراحل JavaScript را از پایه تا زنجیره داده‌ها پشت سر گذاشتید.',
        repairQuestionFa: 'در زنجیره بالا کدام متد تعداد اعضای آرایه را کاهش داد؟',
        repairOptionsFa: ['map', 'filter', 'console.log'],
        repairCorrectIndex: 1,
        simplerExampleCode: 'raw.filter((s) => s >= 60).map((s) => `${s}%`);',
      },
    ],
    questions: [
      {
        id: 'js_3_q1',
        questionFa: 'خروجی [1, 2, 3, 4].filter((n) => n % 2 === 0) چیست؟',
        optionsFa: ['[1, 3]', '[2, 4]', '[false, true, false, true]', '2'],
        correctIndex: 1,
        explanationFa: 'filter فقط اعداد زوج (باقی‌مانده تقسیم بر ۲ برابر صفر) را نگه می‌دارد.',
        hintFa: 'شرط زوج بودن اعداد.',
      },
      {
        id: 'js_3_q2',
        questionFa: 'طول آرایه خروجی متد map نسبت به آرایه ورودی چگونه است؟',
        optionsFa: ['همیشه نصف است', 'همیشه ۱ است', 'برابر با طول آرایه ورودی است', 'تصادفی است'],
        correctIndex: 2,
        explanationFa: 'map به ازای هر عضو ورودی دقیقاً یک عضو تبدیل‌شده در آرایه جدید می‌سازد.',
        hintFa: 'تبدیل یک‌به‌یک اعضا.',
      },
      {
        id: 'js_3_q3',
        questionFa: 'آیا متدهای map و filter آرایه اصلی را تغییر (Mutate) می‌دهند؟',
        optionsFa: ['بله، آرایه اصلی را پاک می‌کنند', 'فقط روی رشته‌ها کار می‌کنند', 'بستگی به مرورگر دارد', 'خیر، آرایه جدید برمی‌گردانند'],
        correctIndex: 3,
        explanationFa: 'عدم تغییر آرایه اصلی اصل کلیدی برنامه‌نویسی تمیز و React است.',
        hintFa: 'Immutability در پردازش داده.',
      },
      {
        id: 'js_3_q4',
        questionFa: 'برای گرفتن تعداد اعضای آرایه خروجیِ passed کدام صحیح است؟',
        optionsFa: ['passed.length', 'passed.size()', 'passed.count', 'passed.total'],
        correctIndex: 0,
        explanationFa: 'ویژگی .length تعداد عناصر آرایه را برمی‌گرداند.',
        hintFa: 'ویژگی بدون پرانتز.',
      },
      {
        id: 'js_3_q5',
        questionFa: 'اگر بخواهید تمام اسم‌های آرایه ["ali", "sara"] را با حروف بزرگ بسازید کدام متد مناسب است؟',
        optionsFa: ['filter', 'map', 'pop', 'shift'],
        correctIndex: 1,
        explanationFa: 'تبدیل تک‌تک آیتم‌ها کار متد map است.',
        hintFa: 'تبدیل تک‌به‌تک = map.',
      },
    ],
  },
];
