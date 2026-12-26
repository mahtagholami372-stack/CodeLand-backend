import type { LevelRecord } from '../src/shared/codelandTypes.ts';

export const SEED_LEVELS_MOBILE_TOOLS: LevelRecord[] = [
  // =========================================================================
  // UNIT 4: REACT FOREST (4 Levels: Easy -> Medium -> Medium -> Hard)
  // =========================================================================
  {
    id: 'react_lvl_1',
    regionId: 'react_forest',
    orderIndex: 1,
    contentVersion: 3,
    difficulty: 'easy',
    unitNumber: 4,
    unitTitleFa: 'واحد ۴ · جنگل React',
    nodeType: 'lesson',
    prerequisiteLevelIds: ['js_lvl_3'],
    whyLearnFa:
      'React رابط کاربری را به قطعات مستقل و قابل‌استفاده مجدد (Component) می‌شکند؛ ابتدا نحوه import/export، نوشتن JSX و شرط ساده را می‌آموزید.',
    unlocksNextFa: 'مدیریت وضعیت با useState و قوانین Hookها',
    titleFa: 'کامپوننت‌ها، JSX و شرط‌های نمایش',
    titleEn: 'Components, JSX & Conditional UI',
    xpReward: 75,
    estimatedMinutes: 5,
    lesson: {
      titleFa: 'ساخت کامپوننت تابعی، import/export و JSX',
      titleEn: 'Functional Components, Modules & JSX',
      summaryFa:
        'در پروژه‌های React کامپوننت‌ها را با export تعریف و با import در فایل‌های دیگر استفاده می‌کنیم؛ هر کامپوننت فقط یک ریشه JSX برمی‌گرداند.',
      bodyFa:
        'پروژه‌های React معمولاً با ابزارهایی مثل Vite ساختار می‌گیرند و هر فایل می‌تواند یک کامپوننت را با export function خروجی دهد تا فایل دیگر با import { ... } آن را وارد کند. نام کامپوننت حتماً باید با حرف بزرگ انگلیسی (PascalCase) شروع شود تا React آن را از تگ‌های معمولی HTML تشخیص دهد. در JSX به‌جای class از className استفاده می‌کنیم، تگ‌های تکی مثل <input /> باید با اسلش بسته شوند، و برای درج متغیر یا شرط کوتاه (مثل isPro && <span>ویژه</span> یا عملگر سه‌تایی ? :) از آکولاد {} کمک می‌گیریم. اگر بخواهیم چند تگ هم‌سطح برگردانیم، آن‌ها را داخل یک تگ ریشه یا Fragment می‌پیچیم.',
      keyTakeawayFa:
        'نام کامپوننت با حرف بزرگ، استفاده از className و بستن کامل تگ‌ها در JSX اجباری است؛ شرط‌های نمایش با && یا ?: داخل {} نوشته می‌شوند.',
      codeLanguage: 'jsx',
      codeSnippet: `import { Badge } from './Badge';

export function WelcomeCard({ name, isPro }) {
  return (
    <>
      <div className="card">
        <h3>سلام، {name}!</h3>
        {isPro && <Badge label="حرفه‌ای" />}
      </div>
    </>
  );
}`,
      commonMistakeTitleFa: 'اشتباه رایج: حروف کوچک در نام کامپوننت یا استفاده از class',
      commonMistakeExplainFa:
        'اگر نام تابع را welcomeCard بگذارید، React آن را یک تگ ناشناس HTML فرض می‌کند؛ همچنین استفاده از class به‌جای className در JSX استاندارد نیست.',
    },
    interactiveExercises: [
      {
        kind: 'predict_output',
        id: 'ex_react1_easy_predict',
        difficulty: 'easy',
        conceptId: 'concept_react_jsx',
        conceptTitleFa: 'رندر شرطی و درج متغیر در JSX',
        promptFa: 'گام ۱ (آسان): اگر مقدار xp برابر 120 و isNew برابر true باشد، خروجی کامپوننت زیر چیست؟',
        hintFa: 'داخل آکولاد {} مقدار متغیر و نتیجه شرط && بررسی می‌شود.',
        codeLanguage: 'jsx',
        code: 'function XpLabel() {\n  const xp = 120;\n  const isNew = true;\n  return <p>امتیاز: {xp} {isNew && "جدید"}</p>;\n}',
        options: [
          {
            label: 'امتیاز: {xp} جدید',
            misconceptionFa: 'آکولاد {} در JSX مقدار واقعی متغیر xp را جایگزین می‌کند و عیناً نام متغیر چاپ نمی‌شود.',
          },
          { label: 'امتیاز: 120 جدید' },
          {
            label: 'خطای نحوی (Syntax Error)',
            misconceptionFa: 'قرار دادن متغیر و عبارت && درون {} کاملاً در JSX معتبر است.',
          },
        ],
        correctIndex: 1,
        successExplanationFa: 'دقیقاً! آکولاد {} مقدار متغیر xp و بخش دوم شرط && را در خروجی قرار می‌دهد.',
        repairQuestionFa: 'برای ارزیابی یک متغیر یا عبارت JavaScript داخل JSX از چه علامتی استفاده می‌کنیم؟',
        repairOptionsFa: ['{{variable}}', '{variable}', '$variable'],
        repairCorrectIndex: 1,
        simplerExampleCode: 'const name = "نیما";\nreturn <h1>{name}</h1>;',
      },
      {
        kind: 'find_bug',
        id: 'ex_react1_med_bug',
        difficulty: 'medium',
        conceptId: 'concept_react_jsx',
        conceptTitleFa: 'قانون نام‌گذاری و className در JSX',
        promptFa: 'گام ۲ (متوسط): در این کد JSX یک ویژگی مطابق استاندارد React نوشته نشده است. روی آن خط کلیک کنید:',
        hintFa: 'در جاوااسکریپت یک کلمه کلیدی رزرو شده داریم که نمی‌تواند مستقیماً صفت تگ باشد.',
        codeLanguage: 'jsx',
        lines: [
          'export function LessonCard() {',
          '  return (',
          '    <section class="card-box">',
          '      <h2>درس اول</h2>',
          '    </section>',
          '  );',
          '}',
        ],
        bugLineIndex: 2,
        lineFeedbackFa: [
          'خط ۱ تعریف و export کامپوننت با حرف بزرگ صحیح است.',
          'خط ۲ پرانتز باز return درست است.',
          'دقیقاً! در JSX به‌جای صفت class باید className بنویسید.',
          'خط ۴ تیتر درست است.',
          'خط ۵ بستن تگ درست است.',
          'خط ۶ بستن پرانتز درست است.',
          'خط ۷ بستن بدنه تابع درست است.',
        ],
        fixedLine: '    <section className="card-box">',
        successExplanationFa: 'عالی! در React همیشه به جای class از className استفاده می‌کنیم.',
        repairQuestionFa: 'معادل صحیح صفت class در JSX چیست؟',
        repairOptionsFa: ['cssClass', 'classList', 'className'],
        repairCorrectIndex: 2,
        simplerExampleCode: '<div className="box">محتوا</div>',
      },
      {
        kind: 'fill_blank',
        id: 'ex_react1_hard_fill',
        difficulty: 'hard',
        conceptId: 'concept_react_jsx',
        conceptTitleFa: 'وارد کردن کامپوننت و بستن تگ ریشه',
        promptFa:
          'گام ۳ (چالشی): در JSX دو تگ هم‌سطح نمی‌توانند بدون والد مشترک برگردانده شوند. علامت درست بستن این ظرف نامرئی چیست؟',
        hintFa: 'در خط سوم یک تگ بی‌نام باز شده است؛ تگ پایانی باید با اسلش بسته شود و بدون ساخت گره در DOM باشد.',
        codeLanguage: 'jsx',
        beforeBlank: 'function Header() {\n  return (\n    <>\n      <h1>عنوان</h1>\n      <p>توضیح کوتاه</p>\n    ',
        afterBlank: '\n  );\n}',
        tokens: ['</div>', '</fragment>', '</>', '<>'],
        correctToken: '</>',
        tokenMisconceptions: {
          '</div>': 'تگ باز بالا یک ظرف بی‌نام است نه <div>، پس نام آن در تگ پایانی نمی‌آید.',
          '</fragment>': 'برای جفت بازشدنِ کوتاه بدون نام تگ، تگ پایانی هم نامی ندارد.',
          '<>': 'علامت <> تگ باز است؛ تگ پایانی حتماً اسلش / دارد.',
        },
        successExplanationFa: 'آفرین! React Fragment (<>...</>) چند المان را بدون افزودن تگ اضافی به DOM گروه‌بندی می‌کند.',
        repairQuestionFa: 'کدام جفت تگ، چند عنصر JSX را بدون افزودن گره اضافی به DOM گروه‌بندی می‌کند؟',
        repairOptionsFa: ['<div/>', '<>...</>', '<group>...</group>'],
        repairCorrectIndex: 1,
        simplerExampleCode: '<>\n  <h1>سلام</h1>\n  <p>متن</p>\n</>',
      },
    ],
    questions: [
      {
        id: 'react_1_q1',
        questionFa: 'نام یک کامپوننت در React حتماً باید با چه حرفی شروع شود؟',
        optionsFa: [
          'حرف کوچک انگلیسی',
          'حرف بزرگ انگلیسی (PascalCase)',
          'عدد انگلیسی',
          'علامت زیرخط (_)',
        ],
        correctIndex: 1,
        explanationFa: 'React نام‌های با حرف کوچک را تگ بومی HTML و با حرف بزرگ را کامپوننت در نظر می‌گیرد.',
        hintFa: 'مثل UserCard نه userCard.',
      },
      {
        id: 'react_1_q2',
        questionFa: 'در JSX به جای ویژگی HTMLِ class چه می‌نویسیم؟',
        optionsFa: ['classList', 'styleClass', 'className', 'cssName'],
        correctIndex: 2,
        explanationFa: 'چون class کلمه کلیدی رزروشده در JavaScript است، در JSX از className استفاده می‌شود.',
        hintFa: 'ترکیب class و Name.',
      },
      {
        id: 'react_1_q3',
        questionFa: 'وظیفه <>...</> (Fragment) در React چیست؟',
        optionsFa: [
          'ارسال درخواست شبکه به سرور',
          'تغییر خودکار رنگ صفحه',
          'گروه‌بندی چند تگ هم‌سطح بدون ساخت گره اضافی در DOM',
          'حذف کردن کامپوننت از حافظه',
        ],
        correctIndex: 2,
        explanationFa: 'Fragment اجازه می‌دهد چند المان را بدون نیاز به <div> اضافه برگردانید.',
        hintFa: 'حل خطای داشتن یک والد واحد در JSX.',
      },
      {
        id: 'react_1_q4',
        questionFa: 'برای نمایش شرطی یک برچسب وقتی isAdmin درست است، کدام عبارت در JSX معتبر است؟',
        optionsFa: [
          '{isAdmin && <span>مدیر</span>}',
          '{if (isAdmin) <span>مدیر</span>}',
          '<span if={isAdmin}>مدیر</span>',
          '${isAdmin ? "مدیر" : ""}',
        ],
        correctIndex: 0,
        explanationFa: 'درون {} فقط Expression مجاز است؛ بنابراین && و عملگر سه‌تایی ?: کار می‌کنند ولی دستور if خطا می‌دهد.',
        hintFa: 'در JSX از عملگر منطقی && استفاده می‌کنیم.',
      },
      {
        id: 'react_1_q5',
        questionFa: 'تگ‌های تک‌خطی مثل <input> در JSX چه قانونی دارند؟',
        optionsFa: [
          'نباید بسته شوند',
          'حتماً باید با /> بسته شوند',
          'فقط با </div> بسته می‌شوند',
          'در JSX مجاز نیستند',
        ],
        correctIndex: 1,
        explanationFa: 'در JSX تمام تگ‌ها باید صراحتاً بسته شوند؛ چه با تگ پایانی و چه به صورت خودبسته />.',
        hintFa: 'Self-closing tag در JSX اجباری است.',
      },
    ],
  },
  {
    id: 'react_lvl_2',
    regionId: 'react_forest',
    orderIndex: 2,
    contentVersion: 3,
    difficulty: 'medium',
    unitNumber: 4,
    unitTitleFa: 'واحد ۴ · جنگل React',
    nodeType: 'lesson',
    prerequisiteLevelIds: ['react_lvl_1'],
    whyLearnFa:
      'هر دکمه، شمارنده قلب و فرم در React با useState زنده می‌شود؛ همچنین قوانین صدا زدن Hookها و فرم تابعی آپدیت از باگ‌های رایج جلوگیری می‌کند.',
    unlocksNextFa: 'ارسال Props، children و رندر لیست‌ها',
    titleFa: 'مدیریت وضعیت با useState و قوانین Hook',
    titleEn: 'React State, Rules of Hooks & Functional Updates',
    xpReward: 85,
    estimatedMinutes: 5,
    lesson: {
      titleFa: 'واکنش‌گرایی با useState و آپدیت امن وضعیت',
      titleEn: 'Interactive UI with useState',
      summaryFa:
        'تغییر State فقط با تابع setter انجام می‌شود؛ Hookها باید در بالاترین سطح کامپوننت صدا زده شوند و برای وابستگی به مقدار قبلی از فرم تابعی prev استفاده می‌کنیم.',
      bodyFa:
        'وقتی const [count, setCount] = useState(0) می‌نویسید، count مقدار فعلی State و setCount تابع به‌روزرسانی آن است که پس از اجرا کامپوننت را دوباره رندر می‌کند. دو قانون حیاتی برای Hookها وجود دارد (Rules of Hooks): اول اینکه Hook را فقط در بالاترین سطح بدنه کامپوننت صدا بزنید و هرگز داخل شرط if یا حلقه نگذارید، چون React ترتیب اجرای Hookها را حفظ می‌کند. دوم اینکه اگر مقدار جدید بر اساس مقدار قبلی حساب می‌شود (مثلاً افزایش شمارنده در کلیک‌های سریع پیاپی)، بهتر است فرم تابعی setCount((prev) => prev + 1) را به کار ببرید تا همیشه تازه‌ترین مقدار قبلی دریافت شود.',
      keyTakeawayFa:
        'Hookها همیشه در سطح اول بدنه کامپوننت صدا زده می‌شوند؛ برای آپدیت متکی بر مقدار قبلی از setState(prev => ...) و در رویدادها از () => استفاده کنید.',
      codeLanguage: 'jsx',
      codeSnippet: `import { useState } from 'react';

export function Counter() {
  const [count, setCount] = useState(0);
  return (
    <button onClick={() => setCount((prev) => prev + 1)}>
      کلیک‌ها: {count}
    </button>
  );
}`,
      commonMistakeTitleFa: 'اشتباه رایج: اجرای مستقیم setter در onClick یا داخل شرط',
      commonMistakeExplainFa:
        'نوشتن onClick={setCount(count + 1)} بدون () => تابع را بلافاصله هنگام رندر اجرا کرده و باعث حلقه بی‌نهایت رندر می‌شود!',
    },
    interactiveExercises: [
      {
        kind: 'predict_output',
        id: 'ex_react2_easy_predict',
        difficulty: 'easy',
        conceptId: 'concept_react_state',
        conceptTitleFa: 'مقدار اولیه در useState',
        promptFa: 'گام ۱ (آسان): وقتی کامپوننت زیر برای اولین بار رندر می‌شود، روی دکمه چه متنی دیده می‌شود؟',
        hintFa: 'ورودی پرانتز useState مقدار اولیه اولین رندر را تعیین می‌کند.',
        codeLanguage: 'jsx',
        code: 'const [hearts, setHearts] = useState(5);\nreturn <button>قلب‌ها: {hearts}</button>;',
        options: [
          {
            label: 'قلب‌ها: 0',
            misconceptionFa: 'مقدار اولیه داخل پرانتز useState عدد ۵ داده شده است.',
          },
          {
            label: 'قلب‌ها: setHearts',
            misconceptionFa: 'setHearts تابع تغییر وضعیت است، نه مقدار نمایش‌داده‌شده در {hearts}.',
          },
          { label: 'قلب‌ها: 5' },
        ],
        correctIndex: 2,
        successExplanationFa: 'دقیقاً! ورودیِ useState مقدار اولیه در رندر اول را مشخص می‌کند.',
        repairQuestionFa: 'در const [x, setX] = useState(10)، مقدار اولیه x در اولین رندر چیست؟',
        repairOptionsFa: ['0', '10', 'undefined'],
        repairCorrectIndex: 1,
        simplerExampleCode: 'const [hearts, setHearts] = useState(5);',
      },
      {
        kind: 'fill_blank',
        id: 'ex_react2_med_fill',
        difficulty: 'medium',
        conceptId: 'concept_react_state',
        conceptTitleFa: 'به‌روزرسانی امن State در رویداد کلیک',
        promptFa: 'گام ۲ (متوسط): تکه کد درست را برای افزایش امتیاز هنگام کلیک روی دکمه انتخاب کنید:',
        hintFa: 'در React فقط تابع دوم بازگشتی از useState باعث به‌روزرسانی UI می‌شود.',
        codeLanguage: 'jsx',
        beforeBlank: 'const [xp, setXp] = useState(0);\n<button onClick={() => ',
        afterBlank: '((prev) => prev + 10)}>+10 XP</button>',
        tokens: ['xp', 'useState', 'setXp', 'return'],
        correctToken: 'setXp',
        tokenMisconceptions: {
          xp: 'xp یک عدد است و تابع تغییر وضعیت نیست.',
          useState: 'Hookها را نمی‌توان داخل رویداد onClick صدا زد.',
          return: 'return دستور بازگشت تابع است نه به‌روزرسانی State.',
        },
        successExplanationFa: 'آفرین! استفاده از setXp با فرم تابعی prev امن‌ترین راه تغییر State است.',
        repairQuestionFa: 'کدام روش State را هنگام کلیک روی دکمه در React به‌درستی آپدیت می‌کند؟',
        repairOptionsFa: [
          'onClick={() => setXp((prev) => prev + 1)}',
          'xp = xp + 1',
          'useState(xp + 1)',
        ],
        repairCorrectIndex: 0,
        simplerExampleCode:
          'const [xp, setXp] = useState(0);\n<button onClick={() => setXp((prev) => prev + 1)}>افزایش</button>',
      },
      {
        kind: 'find_bug',
        id: 'ex_react2_hard_bug',
        difficulty: 'hard',
        conceptId: 'concept_react_state',
        conceptTitleFa: 'خطای اجرای فوری setter هنگام رندر',
        promptFa:
          'گام ۳ (چالشی): این کامپوننت به جای صبر کردن برای کلیک کاربر، در همان لحظه رندر تابع setOpen را اجرا می‌کند و باعث حلقه بی‌نهایت می‌شود. روی خط مشکل‌دار کلیک کنید:',
        hintFa: 'در صفت رویداد باید یک ارجاع به تابع پاس داده شود، نه نتیجه اجرای فوری آن.',
        codeLanguage: 'jsx',
        lines: [
          'function ModalButton() {',
          '  const [open, setOpen] = useState(false);',
          '  return (',
          '    <button onClick={setOpen(true)}>باز کردن</button>',
          '  );',
          '}',
        ],
        bugLineIndex: 3,
        lineFeedbackFa: [
          'خط ۱ تعریف کامپوننت صحیح است.',
          'خط ۲ تعریف useState در سطح اول تابع صحیح است.',
          'خط ۳ شروع return درست است.',
          'دقیقاً! باید بنویسید onClick={() => setOpen(true)} تا فقط هنگام کلیک اجرا شود.',
          'خط ۵ بستن پرانتز درست است.',
          'خط ۶ بستن تابع درست است.',
        ],
        fixedLine: '    <button onClick={() => setOpen(true)}>باز کردن</button>',
        successExplanationFa: 'فوق‌العاده! جلوی حلقه بی‌نهایت رندر در رویداد کلیک را گرفتید.',
        repairQuestionFa: 'چگونه رویداد onClick را بدون اجرای فوری در لحظه رندر می‌نویسیم؟',
        repairOptionsFa: [
          'onClick={setOpen(true)}',
          'onClick={() => setOpen(true)}',
          'onClick="setOpen(true)"',
        ],
        repairCorrectIndex: 1,
        simplerExampleCode: '<button onClick={() => setOpen(true)}>باز کن</button>',
      },
    ],
    questions: [
      {
        id: 'react_2_q1',
        questionFa: 'چرا در React از متغیر معمولی به جای useState برای داده‌های متغیر رابط کاربری استفاده نمی‌کنیم؟',
        optionsFa: [
          'چون let در React خطای نحوی می‌دهد',
          'چون تغییر متغیر معمولی باعث رندر مجدد (Re-render) صفحه نمی‌شود',
          'چون useState فقط برای اعداد است',
          'تفاوتی از نظر نمایش ندارند',
        ],
        correctIndex: 1,
        explanationFa: 'تابع setter در useState به React خبر می‌دهد که UI باید دوباره رندر شود.',
        hintFa: 'ارتباط بین State و Re-render.',
      },
      {
        id: 'react_2_q2',
        questionFa: 'خروجی useState(false) شامل چه مواردی است؟',
        optionsFa: [
          'فقط یک عدد ثابت',
          'یک فایل HTML آماده',
          'یک آرایه دوتایی شامل مقدار فعلی و تابع تغییر مقدار',
          'یک Promise ناهمزمان',
        ],
        correctIndex: 2,
        explanationFa: 'با Array Destructuring دو مقدار [state, setState] را دریافت می‌کنیم.',
        hintFa: 'سمت چپ const [...] چیست؟',
      },
      {
        id: 'react_2_q3',
        questionFa: 'کدام شکل نوشتن رویداد کلیک روی دکمه در React درست است؟',
        optionsFa: [
          'onclick="save()"',
          'onClick={save()}',
          'onTap={save}',
          'onClick={() => save()}',
        ],
        correctIndex: 3,
        explanationFa: 'نام رویداد در React به صورت camelCase (onClick) است و باید تابع به آن پاس داده شود.',
        hintFa: 'camelCase به همراه تابع فلشی.',
      },
      {
        id: 'react_2_q4',
        questionFa: 'آیا مجاز هستیم useState را داخل یک شرط if یا حلقه for صدا بزنیم؟',
        optionsFa: [
          'بله، در هر جایی از کامپوننت مجاز است',
          'فقط داخل حلقه while مجاز است',
          'خیر، Hookها همیشه باید در بالاترین سطح بدنه کامپوننت صدا زده شوند',
          'بستگی به مرورگر کاربر دارد',
        ],
        correctIndex: 2,
        explanationFa: 'طبق Rules of Hooks، React برای ردیابی وضعیت به ترتیب ثابت فراخوانی Hookها در هر رندر وابسته است.',
        hintFa: 'ترتیب ثابت Hookها در هر رندر.',
      },
      {
        id: 'react_2_q5',
        questionFa: 'برای تغییر State بر اساس مقدار قبلی (مثلاً در کلیک‌های سریع پیاپی) کدام روش امن‌تر است؟',
        optionsFa: [
          'setCount((prev) => prev + 1)',
          'count++',
          'useState(count + 1)',
          'count = count + 1',
        ],
        correctIndex: 0,
        explanationFa: 'فرم تابعی setter همیشه تازه‌ترین مقدار State را در پارامتر prev تحویل می‌دهد.',
        hintFa: 'ارسال تابع با پارامتر prev.',
      },
    ],
  },
  {
    id: 'react_lvl_3',
    regionId: 'react_forest',
    orderIndex: 3,
    contentVersion: 3,
    difficulty: 'medium',
    unitNumber: 4,
    unitTitleFa: 'واحد ۴ · جنگل React',
    nodeType: 'lesson',
    prerequisiteLevelIds: ['react_lvl_2'],
    whyLearnFa:
      'تمام اپلیکیشن‌های واقعی رابط کاربری را با ارسال Props (و children) به فرزندان و رندر لیست‌ها با map و key می‌سازند.',
    unlocksNextFa: 'فرم‌های کنترل‌شده، useEffect و دریافت داده از سرور',
    titleFa: 'ارسال Props، children و رندر لیست‌ها',
    titleEn: 'Props, Children & Rendering Lists',
    xpReward: 90,
    estimatedMinutes: 5,
    lesson: {
      titleFa: 'ارتباط والد به فرزند با Props و ویژگی key در لیست‌ها',
      titleEn: 'Props, Children & List Keys',
      summaryFa:
        'Props داده‌ها را از والد به فرزند می‌رسانند (و تغییر State والد باعث رندر مجدد فرزند با Prop جدید می‌شود)؛ prop خاص children محتوای بین تگ باز و بسته را نگه می‌دارد.',
      bodyFa:
        'Props ورودی‌های فقط‌خواندنی کامپوننت هستند که جریان داده از بالا به پایین را می‌سازند. هرگاه State در کامپوننت والد تغییر کند و مقدار آن به عنوان Prop به فرزند داده شده باشد، کامپوننت فرزند نیز با مقدار جدید Prop دوباره رندر می‌شود. علاوه بر Props معمولی، prop ویژه children هر محتوای JSX را که بین تگ باز و بسته کامپوننت قرار بگیرد دریافت می‌کند (مثل <Card><p>متن</p></Card>). هنگام رندر آرایه‌ها با متد map، روی هر آیتم یک ویژگی key یکتا و پایدار (مثل item.id نه index متغیر) بگذارید.',
      keyTakeawayFa:
        'Props فقط‌خواندنی هستند؛ تغییر State والد فرزندِ دریافت‌کننده Prop را دوباره رندر می‌کند؛ در رندر لیست با map حتماً key={item.id} بگذارید.',
      codeLanguage: 'jsx',
      codeSnippet: `function Panel({ title, children }) {
  return (
    <div className="panel">
      <h4>{title}</h4>
      {children}
    </div>
  );
}

function RegionList({ regions }) {
  return (
    <Panel title="نقشه مسیر">
      <ul>
        {regions.map((r) => (
          <li key={r.id}>{r.titleFa}</li>
        ))}
      </ul>
    </Panel>
  );
}`,
      commonMistakeTitleFa: 'اشتباه رایج: فراموشی key یا تغییر مستقیم Props در فرزند',
      commonMistakeExplainFa:
        'بدون key یکتا، React هنگام تغییر لیست دچار باگ در وضعیت فرم‌ها و ترتیب ردیف‌ها می‌شود و تغییر مستقیم props هم مجاز نیست.',
    },
    interactiveExercises: [
      {
        kind: 'predict_output',
        id: 'ex_react3_easy_predict',
        difficulty: 'easy',
        conceptId: 'concept_react_lists_props',
        conceptTitleFa: 'خواندن Props و children در کامپوننت فرزند',
        promptFa: 'گام ۱ (آسان): اگر <LessonBadge title="HTML" xp={50} /> رندر شود، خروجی چیست؟',
        hintFa: 'title و xp با Destructuring از شیء Props خوانده می‌شوند.',
        codeLanguage: 'jsx',
        code: 'function LessonBadge({ title, xp }) {\n  return <span>{title} (+{xp} XP)</span>;\n}',
        options: [
          {
            label: 'title (+xp XP)',
            misconceptionFa: 'آکولاد {} مقدار واقعی Props را جایگزین می‌کند.',
          },
          { label: 'HTML (+50 XP)' },
          {
            label: 'فقط 50',
            misconceptionFa: 'هر دو propِ title و xp در خروجی نمایش داده می‌شوند.',
          },
        ],
        correctIndex: 1,
        successExplanationFa: 'دقیقاً! Props داده‌ها را تمیز از والد به فرزند می‌رسانند.',
        repairQuestionFa: 'آیا کامپوننت فرزند اجازه دارد مقدار Props ورودی را مستقیم تغییر دهد؟',
        repairOptionsFa: [
          'بله، با props.title = ...',
          'فقط در رندر اول',
          'خیر، Props فقط‌خواندنی (Read-only) هستند',
        ],
        repairCorrectIndex: 2,
        simplerExampleCode: '<Badge title="CSS" />',
      },
      {
        kind: 'fill_blank',
        id: 'ex_react3_med_fill',
        difficulty: 'medium',
        conceptId: 'concept_react_lists_props',
        conceptTitleFa: 'ویژگی key در رندر لیست',
        promptFa: 'گام ۲ (متوسط): برای ردیابی دقیق آیتم‌های لیست توسط React هنگام رندر با map، نام ویژگی الزامی را انتخاب کنید:',
        hintFa: 'شناسه سه‌حرفی مخصوص React که باید بین خواهر و برادرهای لیست یکتا باشد.',
        codeLanguage: 'jsx',
        beforeBlank: '{items.map((item) => (\n  <li ',
        afterBlank: '={item.id}>{item.name}</li>\n))}',
        tokens: ['id', 'key', 'name', 'ref'],
        correctToken: 'key',
        tokenMisconceptions: {
          id: 'id صفت HTML است اما React برای ردیابی ردیف‌های لیست به ویژگی خاص key نیاز دارد.',
          name: 'name برای فیلدهای فرم کاربرد دارد.',
          ref: 'ref برای ارجاع مستقیم به عنصر DOM است.',
        },
        successExplanationFa: 'عالی! key={item.id} بهترین و پایدارترین انتخاب است.',
        repairQuestionFa: 'مقدار key در رندر لیست با map چه ویژگی باید داشته باشد؟',
        repairOptionsFa: [
          'همیشه برابر با صفر',
          'یک عدد تصادفی در هر رندر',
          'یکتا و پایدار برای هر آیتم (مثل item.id)',
        ],
        repairCorrectIndex: 2,
        simplerExampleCode: 'items.map((x) => <li key={x.id}>{x.title}</li>)',
      },
      {
        kind: 'order_lines',
        id: 'ex_react3_hard_order',
        difficulty: 'hard',
        conceptId: 'concept_react_lists_props',
        conceptTitleFa: 'ساخت کامل کامپوننت لیست با Props',
        promptFa: 'گام ۳ (چالشی): خطوط را برای ساخت یک کامپوننت معتبر React که لیست tags را داخل <ul> نمایش می‌دهد مرتب کنید:',
        hintFa: 'امضای تابع و بلوک بازگشت در بیرون قرار می‌گیرند و تگ لیست حلقه map را در بر می‌گیرد.',
        codeLanguage: 'jsx',
        correctOrder: [
          'function TagList({ tags }) {',
          '  return (',
          '    <ul>',
          '      {tags.map((t) => <li key={t}>{t}</li>)}',
          '    </ul>',
          '  );',
          '}',
        ],
        orderMisconceptionFa:
          'در React ابتدا تابع تعریف می‌شود، سپس return و ظرف <ul> باز می‌شوند، داخل آن آرایه map می‌شود و در نهایت تگ و پرانتز و تابع به ترتیب بسته می‌شوند.',
        initialScrambled: [
          '    <ul>',
          '  return (',
          '      {tags.map((t) => <li key={t}>{t}</li>)}',
          'function TagList({ tags }) {',
          '  );',
          '    </ul>',
          '}',
        ],
        successExplanationFa: 'آفرین! کامپوننت لیست با Props و key را کاملاً درست چیدید.',
        repairQuestionFa: 'برای رندر یک آرایه در JSX از کدام متد آرایه جاوااسکریپت استفاده می‌کنیم؟',
        repairOptionsFa: ['forEach', 'map', 'splice'],
        repairCorrectIndex: 1,
        simplerExampleCode: '<ul>{tags.map((t) => <li key={t}>{t}</li>)}</ul>',
      },
    ],
    questions: [
      {
        id: 'react_3_q1',
        questionFa: 'Props و children در React چه نقشی دارند؟',
        optionsFa: [
          'ذخیره رمز عبور در مرورگر',
          'ارسال داده و محتوای JSX از کامپوننت والد به کامپوننت فرزند',
          'جایگزین فایل CSS',
          'اتصال مستقیم به پایگاه داده',
        ],
        correctIndex: 1,
        explanationFa: 'Props جریان داده از والد به فرزند را برقرار می‌کنند و children محتوای درونی تگ کامپوننت را منتقل می‌کند.',
        hintFa: 'Properties و محتوای درون تگ کامپوننت.',
      },
      {
        id: 'react_3_q2',
        questionFa: 'چرا استفاده از key={item.id} در رندر لیست‌ها ضروری است؟',
        optionsFa: [
          'باعث بزرگ شدن فونت لیست می‌شود',
          'آیتم‌ها را به حروف الفبا مرتب می‌کند',
          'به React کمک می‌کند تغییر، اضافه یا حذف هر آیتم را دقیق تشخیص دهد',
          'برای رمزنگاری شبکه است',
        ],
        correctIndex: 2,
        explanationFa: 'الگوریتم Reconciliation در React با کمک key هویت هر ردیف را بین رندرها حفظ می‌کند.',
        hintFa: 'بهینه‌سازی و پایداری به‌روزرسانی لیست.',
      },
      {
        id: 'react_3_q3',
        questionFa: 'کدام متد آرایه در JSX مستقیم لیست المان‌ها را برمی‌گرداند؟',
        optionsFa: ['array.forEach()', 'array.push()', 'array.map()', 'array.pop()'],
        correctIndex: 2,
        explanationFa: 'forEach مقدار undefined برمی‌گرداند، اما map آرایه جدیدی از عناصر JSX می‌سازد.',
        hintFa: 'متدی که آرایه تبدیل‌شده برمی‌گرداند.',
      },
      {
        id: 'react_3_q4',
        questionFa: 'اگر State در والد تغییر کند و به عنوان Prop به فرزند پاس داده شود چه می‌شود؟',
        optionsFa: [
          'فرزند تغییر نمی‌کند',
          'برنامه متوقف می‌شود',
          'فرزند هم با مقدار جدید Prop دوباره رندر می‌شود',
          'Prop خودکار پاک می‌شود',
        ],
        correctIndex: 2,
        explanationFa: 'تغییر Props ورودی به‌صورت خودکار باعث رندر مجدد کامپوننت فرزند با اطلاعات جدید می‌شود.',
        hintFa: 'ارتباط زنده State والد با Prop فرزند.',
      },
      {
        id: 'react_3_q5',
        questionFa: 'در چه حالتی نباید از index آرایه به عنوان key استفاده کرد؟',
        optionsFa: [
          'وقتی آیتم‌های لیست قابلیت حذف، جابه‌جایی یا اضافه شدن در ابتدا را دارند',
          'هیچ‌وقت نباید از id استفاده کرد',
          'فقط در لیست‌های تک‌آیتمی',
          'وقتی لیست کاملاً ثابت و ایستا است',
        ],
        correctIndex: 0,
        explanationFa: 'با جابه‌جا شدن آیتم‌ها، index تغییر می‌کند و باعث جابه‌جایی اشتباه State فرزندان می‌شود.',
        hintFa: 'پایداری شناسه هنگام تغییر ترتیب.',
      },
    ],
  },
  {
    id: 'react_lvl_effects',
    regionId: 'react_forest',
    orderIndex: 4,
    contentVersion: 3,
    difficulty: 'hard',
    unitNumber: 4,
    unitTitleFa: 'واحد ۴ · جنگل React',
    nodeType: 'milestone',
    prerequisiteLevelIds: ['react_lvl_3'],
    whyLearnFa:
      'اپلیکیشن واقعی داده را از سرور می‌خواند و فرم‌های تعاملی دارد؛ با Controlled Inputs، useEffect و fetch چرخه کامل فرانت‌اند را یاد می‌گیرید.',
    unlocksNextFa: 'دره Kotlin و Android',
    titleFa: 'فرم‌های کنترل‌شده، useEffect و Fetch داده',
    titleEn: 'Controlled Forms, useEffect & Data Fetching',
    xpReward: 100,
    estimatedMinutes: 6,
    lesson: {
      titleFa: 'ارتباط با سرور در useEffect و فرم‌های کنترل‌شده',
      titleEn: 'Effects, API Fetching & Forms',
      summaryFa:
        'در فرم کنترل‌شده مقدار input از State می‌آید (value={name}) و با onChange تغییر می‌کند؛ برای دریافت داده از API بعد از رندر از useEffect با آرایه وابستگی [] استفاده می‌کنیم.',
      bodyFa:
        'در React زمانی که بخواهیم فیلد <input> تحت کنترل کامل State باشد، مقدار آن را به value={text} وصل کرده و در onChange={(e) => setText(e.target.value)} مقدار جدید را ذخیره می‌کنیم؛ در ثبت فرم (onSubmit) نیز با e.preventDefault() از رفرش کل صفحه جلوگیری می‌کنیم. برای عملیات جانبی (Side Effects) مثل دریافت لیست دروس از سرور با fetch، از هوک useEffect استفاده می‌کنیم. آرایه دوم useEffect بسیار مهم است: نوشتن [] خالی یعنی این اثر فقط یک‌بار هنگام نصب کامپوننت اجرا شود، در حالی که گذاشتن یک متغیر مثل [regionId] یعنی با تغییر آن متغیر، اثر دوباره اجرا شود.',
      keyTakeawayFa:
        'Controlled Input با value و onChange کار می‌کند؛ fetch داخل useEffect با آرایه وابستگی [] یا [id] از درخواست بی‌نهایت جلوگیری می‌کند.',
      codeLanguage: 'jsx',
      codeSnippet: `import { useEffect, useState } from 'react';

export function LessonSearch() {
  const [query, setQuery] = useState('');
  const [items, setItems] = useState([]);

  useEffect(() => {
    fetch('/api/v1/curriculum')
      .then((res) => res.json())
      .then((data) => setItems(data.regions || []));
  }, []);

  return (
    <input
      value={query}
      onChange={(e) => setQuery(e.target.value)}
      placeholder="جستجوی درس..."
    />
  );
}`,
      commonMistakeTitleFa: 'اشتباه رایج: فراموشی آرایه وابستگی [] در useEffect',
      commonMistakeExplainFa:
        'اگر آرایه وابستگی را در useEffect نگذارید و داخلش setState صدا بزنید، پس از هر رندر دوباره fetch اجرا شده و حلقه بی‌نهایت رخ می‌دهد!',
    },
    interactiveExercises: [
      {
        kind: 'predict_output',
        id: 'ex_react4_easy_predict',
        difficulty: 'easy',
        conceptId: 'concept_react_effects',
        conceptTitleFa: 'آرایه وابستگی در useEffect',
        promptFa: 'گام ۱ (آسان): کد زیر هنگام نمایش صفحه و سپس با هر کلیک روی دکمه شمارنده چند بار پیام "Loaded" را اجرا می‌کند؟',
        hintFa: 'به آرایه خالی [] در انتهای useEffect دقت کنید.',
        codeLanguage: 'jsx',
        code: 'const [n, setN] = useState(0);\nuseEffect(() => {\n  console.log("Loaded");\n}, []);',
        options: [
          { label: 'فقط یک بار هنگام نصب اولیه کامپوننت' },
          {
            label: 'با هر بار تغییر n دوباره اجرا می‌شود',
            misconceptionFa: 'برای اجرا شدن با تغییر n باید [n] در آرایه وابستگی نوشته شود، نه [].',
          },
          {
            label: 'هرگز اجرا نمی‌شود',
            misconceptionFa: 'آرایه خالی [] به معنی یک بار اجرا بعد از رندر اول است.',
          },
        ],
        correctIndex: 0,
        successExplanationFa: 'دقیقاً! آرایه وابستگی خالی [] یعنی فقط یک‌بار در شروع کار کامپوننت اجرا شود.',
        repairQuestionFa: 'اگر بخواهیم useEffect فقط با تغییر userId دوباره اجرا شود، چه آرایه‌ای می‌دهیم؟',
        repairOptionsFa: ['[]', '[userId]', 'بدون آرایه'],
        repairCorrectIndex: 1,
        simplerExampleCode: 'useEffect(() => {\n  loadProfile(userId);\n}, [userId]);',
      },
      {
        kind: 'fill_blank',
        id: 'ex_react4_med_fill',
        difficulty: 'medium',
        conceptId: 'concept_react_effects',
        conceptTitleFa: 'جلوگیری از رفرش صفحه در ارسال فرم',
        promptFa: 'گام ۲ (متوسط): برای اینکه هنگام ارسال فرم React کل صفحه رفرش نشود، متد صحیح را روی رویداد e بنویسید:',
        hintFa: 'متدی که از رفتار پیش‌فرض مرورگر جلوگیری می‌کند.',
        codeLanguage: 'jsx',
        beforeBlank: 'const handleSubmit = (e) => {\n  e.',
        afterBlank: '();\n  saveLesson();\n};',
        tokens: ['stop', 'preventDefault', 'cancelForm', 'noReload'],
        correctToken: 'preventDefault',
        tokenMisconceptions: {
          stop: 'متد استاندارد DOM در جاوااسکریپت e.preventDefault() است.',
          cancelForm: 'چنین متدی روی رویداد فرم وجود ندارد.',
          noReload: 'این نام استاندارد مرورگر نیست.',
        },
        successExplanationFa: 'آفرین! e.preventDefault() در تمام فرم‌های SPA و React ضروری است.',
        repairQuestionFa: 'چرا در onSubmit فرم React از e.preventDefault() استفاده می‌کنیم؟',
        repairOptionsFa: [
          'برای جلوگیری از رفرش شدن صفحه و از دست رفتن State',
          'برای پاک کردن حافظه مرورگر',
          'برای ارسال خودکار فرم به اینستاگرام',
        ],
        repairCorrectIndex: 0,
        simplerExampleCode: 'function onSubmit(e) {\n  e.preventDefault();\n}',
      },
      {
        kind: 'find_bug',
        id: 'ex_react4_hard_bug',
        difficulty: 'hard',
        conceptId: 'concept_react_effects',
        conceptTitleFa: 'کنترل فیلد ورودی با State',
        promptFa: 'گام ۳ (چالشی): این فیلد متن قفل شده و با تایپ کردن کاربر تغییر نمی‌کند! روی خطی که علت مشکل است کلیک کنید:',
        hintFa: 'در یک Controlled Input هم value و هم تابع به‌روزرسانی هنگام تغییر لازم است.',
        codeLanguage: 'jsx',
        lines: [
          'function NameInput() {',
          '  const [name, setName] = useState("");',
          '  return (',
          '    <input value={name} />',
          '  );',
          '}',
        ],
        bugLineIndex: 3,
        lineFeedbackFa: [
          'خط ۱ تعریف کامپوننت صحیح است.',
          'خط ۲ تعریف State صحیح است.',
          'خط ۳ پرانتز return.',
          'دقیقاً! وقتی value به State وصل است بدون onChange={(e) => setName(e.target.value)} کاربر نمی‌تواند تایپ کند.',
          'خط ۵ بستن پرانتز.',
          'خط ۶ بستن تابع.',
        ],
        fixedLine: '    <input value={name} onChange={(e) => setName(e.target.value)} />',
        successExplanationFa: 'تبریک! جنگل React را با تسلط بر State، Props، فرم‌ها و Effect فتح کردید.',
        repairQuestionFa: 'دو ویژگی اصلی یک Controlled Input در React کدام‌ها هستند؟',
        repairOptionsFa: ['name و type', 'id و for', 'value و onChange'],
        repairCorrectIndex: 2,
        simplerExampleCode: '<input value={name} onChange={(e) => setName(e.target.value)} />',
      },
    ],
    questions: [
      {
        id: 'react_4_q1',
        questionFa: 'هدف اصلی هوک useEffect در React چیست؟',
        optionsFa: [
          'تغییر فونت دکمه‌ها',
          'اجرای عملیات جانبی مثل fetch از سرور یا تایمر پس از رندر کامپوننت',
          'ساخت متغیر محلی ساده',
          'جایگزینی فایل HTML',
        ],
        correctIndex: 1,
        explanationFa: 'useEffect برای همگام‌سازی کامپوننت با سیستم‌های بیرونی مثل API یا تایمرها استفاده می‌شود.',
        hintFa: 'Side Effects مثل دریافت داده از شبکه.',
      },
      {
        id: 'react_4_q2',
        questionFa: 'اگر در useEffect آرایه وابستگی (Dependency Array) را کلاً نگذاریم و داخلش setState صدا بزنیم چه می‌شود؟',
        optionsFa: [
          'فقط یک‌بار اجرا می‌شود',
          'اصلاً اجرا نمی‌شود',
          'پس از هر رندر دوباره اجرا شده و حلقه بی‌نهایت می‌سازد',
          'فقط در موبایل کار می‌کند',
        ],
        correctIndex: 2,
        explanationFa: 'نبود آرایه وابستگی باعث می‌شود افکت بعد از هر بار رندر مجدد اجرا شود.',
        hintFa: 'تفاوت نبودن آرایه با آرایه خالی [].',
      },
      {
        id: 'react_4_q3',
        questionFa: 'در یک Controlled Input، مقدار تایپ‌شده کاربر را چطور از رویداد onChange می‌خوانیم؟',
        optionsFa: ['e.target.value', 'e.value', 'input.text', 'e.currentText'],
        correctIndex: 0,
        explanationFa: 'e.target به عنصر input اشاره دارد و .value متن فعلی داخل آن است.',
        hintFa: 'دسترسی از طریق target رویداد.',
      },
      {
        id: 'react_4_q4',
        questionFa: 'چرا پس از فراخوانی fetch از متد res.json() استفاده می‌کنیم؟',
        optionsFa: [
          'برای تغییر آدرس سرور',
          'برای تبدیل بدنه پاسخ متنی سرور به شیء قابل‌استفاده JavaScript',
          'برای بستن تب مرورگر',
          'برای کش کردن فایل عکس',
        ],
        correctIndex: 1,
        explanationFa: 'پاسخ خام HTTP به صورت جریان داده است و res.json() آن را به داده ساختاریافته JS پارس می‌کند.',
        hintFa: 'تبدیل JSON به شیء جاوااسکریپت.',
      },
      {
        id: 'react_4_q5',
        questionFa: 'در ارسال فرم با onSubmit چرا دستور e.preventDefault() می‌نویسیم؟',
        optionsFa: [
          'تا داده فرم رمزنگاری شود',
          'تا مرورگر صفحه را رفرش نکند و State برنامه از بین نرود',
          'تا دکمه غیرفعال شود',
          'برای ذخیره خودکار در فایل متنی',
        ],
        correctIndex: 1,
        explanationFa: 'رفتار پیش‌فرض <form> ارسال صفحه و رفرش کل مرورگر است که در اپ‌های React با preventDefault متوقف می‌شود.',
        hintFa: 'جلوگیری از reload کامل صفحه.',
      },
    ],
  },

  // =========================================================================
  // UNIT 5: KOTLIN & ANDROID VALLEY (4 Levels: Easy -> Medium -> Medium -> Hard)
  // =========================================================================
  {
    id: 'kotlin_lvl_1',
    regionId: 'kotlin_valley',
    orderIndex: 1,
    contentVersion: 3,
    difficulty: 'easy',
    unitNumber: 5,
    unitTitleFa: 'واحد ۵ · دره Kotlin و Android',
    nodeType: 'lesson',
    prerequisiteLevelIds: ['react_lvl_effects'],
    whyLearnFa:
      'Kotlin زبان رسمی توسعه اندروید است؛ اول تفاوت val و var و ایمنی کامل در برابر خطای null با ?. و ?: را یاد می‌گیرید.',
    unlocksNextFa: 'شرط، حلقه، لیست‌ها و data class در Kotlin',
    titleFa: 'متغیرها و Null Safety در Kotlin',
    titleEn: 'Variables & Null Safety in Kotlin',
    xpReward: 80,
    estimatedMinutes: 5,
    lesson: {
      titleFa: 'val در برابر var، تماس ایمن (?.) و الویس (?:)',
      titleEn: 'Immutability, Safe Calls & Elvis Operator',
      summaryFa:
        'در Kotlin مقادیر ثابت با val و مقادیر تغییرپذیر با var تعریف می‌شوند؛ علامت ? اجازه null می‌دهد و با ?. و ?: ایمن با آن کار می‌کنیم.',
      bodyFa:
        'یکی از مزایای بزرگ Kotlin حذف خطای معروف NullPointerException پیش از اجرای برنامه است. یک متغیر با نوع String به‌طور پیش‌فرض هرگز نمی‌تواند null باشد، مگر آنکه علامت سوال اضافه کرده و String? بنویسید. برای خواندن ویژگی یا متد از یک متغیرِ Nullable، از تماس ایمن (Safe Call) یعنی ?. استفاده می‌کنیم تا اگر مقدار null بود برنامه کرش نکند و صرفاً نتیجه null برگردد. همچنین اپراتور الویس (?:) مشخص می‌کند که اگر سمت چپ null شد، چه مقدار پیش‌فرض امنی جایگزین شود (مثل title ?: "مهمان"). همیشه ابتدا از val استفاده کنید و فقط وقتی مقدار قرار است دوباره انتساب شود سراغ var بروید.',
      keyTakeawayFa:
        'اول val، در صورت نیاز به تغییر var؛ علامت ? برای قابلیت null، اپراتور ?. برای دسترسی ایمن و ?: برای مقدار پیش‌فرض است.',
      codeLanguage: 'kotlin',
      codeSnippet: `val appName: String = "Code Land"
var userXp: Int = 120
val nickname: String? = null

val safeLen = nickname?.length ?: 0
val display = nickname ?: "کاشف"`,
      commonMistakeTitleFa: 'اشتباه رایج: تغییر دادن متغیر val یا گذاشتن null در String معمولی',
      commonMistakeExplainFa:
        'متغیر ساخته‌شده با val فقط یک‌بار مقدار می‌گیرد؛ همچنین انتساب null به String بدون ? خطای کامپایل می‌دهد.',
    },
    interactiveExercises: [
      {
        kind: 'predict_output',
        id: 'ex_kt1_easy_predict',
        difficulty: 'easy',
        conceptId: 'concept_kotlin_null_safety',
        conceptTitleFa: 'پیش‌بینی رفتار val و var و رشته قالبی',
        promptFa: 'گام ۱ (آسان): نتیجه اجرای کد Kotlin زیر چیست؟',
        hintFa: 'متغیر streak با var تعریف شده و علامت $ مقدار آن را داخل متن قرار می‌دهد.',
        codeLanguage: 'kotlin',
        code: 'var streak = 3\nstreak = streak + 1\nprintln("Streak: $streak")',
        options: [
          {
            label: 'Streak: 3',
            misconceptionFa: 'چون streak با var تعریف شده، خط دوم مقدار آن را از ۳ به ۴ تغییر داده است.',
          },
          {
            label: 'خطای کامپایل',
            misconceptionFa: 'تغییر مقدار فقط روی val ممنوع است؛ در var کاملاً مجاز است.',
          },
          { label: 'Streak: 4', isCode: true },
        ],
        correctIndex: 2,
        successExplanationFa: 'آفرین! علامت $ داخل رشته مقدار جدید streak یعنی 4 را چاپ می‌کند.',
        repairQuestionFa: 'برای امتیازی که در طول بازی تغییر می‌کند کدام کلیدواژه مناسب است؟',
        repairOptionsFa: ['val', 'var', 'const'],
        repairCorrectIndex: 1,
        simplerExampleCode: 'var score = 10\nscore = 20',
      },
      {
        kind: 'find_bug',
        id: 'ex_kt1_med_bug',
        difficulty: 'medium',
        conceptId: 'concept_kotlin_null_safety',
        conceptTitleFa: 'تعریف درست متغیر تغییرپذیر',
        promptFa:
          'گام ۲ (متوسط): می‌خواهیم در خط ۳ مقدار قلب کاربر کم شود؛ کدام خط تعریف اشتباهی دارد که مانع کامپایل می‌شود؟ رویش کلیک کنید:',
        hintFa: 'برای اینکه یک متغیر در خطوط بعدی بتواند مقدار جدید بگیرد، تعریف اولیه آن نباید فقط‌خواندنی باشد.',
        codeLanguage: 'kotlin',
        lines: [
          'val userName = "Sara"',
          'val hearts = 5',
          'hearts = hearts - 1',
          'println(hearts)',
        ],
        bugLineIndex: 1,
        lineFeedbackFa: [
          'نام کاربری ثابت است و val انتخاب درستی است.',
          'دقیقاً! چون hearts قرار است در خط بعد تغییر کند، در همین خط باید با var تعریف شود.',
          'عمل کاهش درست است؛ مشکل در نحوه تعریف اولیه hearts در خط بالاست.',
          'چاپ متغیر مشکلی ندارد.',
        ],
        fixedLine: 'var hearts = 5',
        successExplanationFa: 'دقیق! هر متغیری که مقدارش تغییر می‌کند باید از ابتدا با var ساخته شود.',
        repairQuestionFa: 'برای رفع خطای تغییر مقدار روی متغیر hearts چه تعریفی لازم است؟',
        repairOptionsFa: ['val hearts = 5', 'var hearts = 5', 'let hearts = 5'],
        repairCorrectIndex: 1,
        simplerExampleCode: 'var hearts = 5\nhearts = hearts - 1',
      },
      {
        kind: 'fill_blank',
        id: 'ex_kt1_hard_fill',
        difficulty: 'hard',
        conceptId: 'concept_kotlin_null_safety',
        conceptTitleFa: 'اپراتور الویس (?:) در Null Safety',
        promptFa: 'گام ۳ (چالشی): اگر title مقدار null داشت، می‌خواهیم مقدار جایگزین "مهمان" برگردد. اپراتور صحیح Kotlin را بگذارید:',
        hintFa: 'اپراتوری که هنگام null بودن سمت چپ، مقدار پیش‌فرض سمت راست را برمی‌گرداند.',
        codeLanguage: 'kotlin',
        beforeBlank: 'val title: String? = null\nval display = title ',
        afterBlank: ' "مهمان"',
        tokens: ['?.', '!!', '?:', '=='],
        correctToken: '?:',
        tokenMisconceptions: {
          '?.': '?. برای دسترسی ایمن به متد یا ویژگی روی شیء Nullable است، نه دادن مقدار جایگزین.',
          '!!': '!! در صورت null بودن برنامه را با خطای زمان اجرا متوقف می‌کند!',
          '==': '== برای مقایسه برابری و برگرداندن Boolean است.',
        },
        successExplanationFa: 'فوق‌العاده! Elvis Operator (?:) ایمن‌ترین راه تعیین مقدار پیش‌فرض است.',
        repairQuestionFa: 'کدام اپراتور در Kotlin در زمان null بودن، مقدار پیش‌فرض سمت راست را برمی‌گرداند؟',
        repairOptionsFa: ['!!', '?:', '::'],
        repairCorrectIndex: 1,
        simplerExampleCode: 'val name = rawName ?: "Guest"',
      },
    ],
    questions: [
      {
        id: 'kt_1_q1',
        questionFa: 'تفاوت val و var در زبان Kotlin چیست؟',
        optionsFa: [
          'val فقط برای اعداد صحیح است',
          'val فقط یک‌بار مقداردهی می‌شود ولی var قابل تغییر است',
          'var سریع‌تر از val اجرا می‌شود',
          'هیچ تفاوتی بین آن‌ها نیست',
        ],
        correctIndex: 1,
        explanationFa: 'کلمه val مخفف Value (فقط‌خواندنی) و var مخفف Variable (متغیر) است.',
        hintFa: 'ثابت در برابر تغییرپذیر.',
      },
      {
        id: 'kt_1_q2',
        questionFa: 'علامت سوال در نوع String? به چه معناست؟',
        optionsFa: [
          'متغیر حتماً باید خالی بماند',
          'نوع متغیر نامشخص است',
          'متغیر می‌تواند هم متن و هم مقدار null بپذیرد',
          'رشته به صورت خودکار ترجمه می‌شود',
        ],
        correctIndex: 2,
        explanationFa: 'در Kotlin انواع عادی Non-nullable هستند و با ? به Nullable تبدیل می‌شوند.',
        hintFa: 'ممکن است مقدار داشته باشد یا null باشد.',
      },
      {
        id: 'kt_1_q3',
        questionFa: 'اپراتور ?: در کد Kotlin چه نام دارد و چه کاری می‌کند؟',
        optionsFa: [
          'تقسیم صحیح انجام می‌دهد',
          'کد را کامنت می‌کند',
          'اگر سمت چپ null بود، مقدار پیش‌فرض سمت راست را برمی‌گرداند (Elvis)',
          'شرط حلقه می‌سازد',
        ],
        correctIndex: 2,
        explanationFa: 'Elvis Operator (?:) برای تعیین مقدار پیش‌فرض امن در زمان null بودن استفاده می‌شود.',
        hintFa: 'مدیریت مقدار جایگزین برای null.',
      },
      {
        id: 'kt_1_q4',
        questionFa: 'کدام تعریف در Kotlin باعث خطای کامپایل می‌شود؟',
        optionsFa: [
          'val name: String? = null',
          'var score = 10',
          'val pi = 3.14',
          'val name: String = null',
        ],
        correctIndex: 3,
        explanationFa: 'نوع String بدون علامت سوال نمی‌تواند مقدار null بپذیرد.',
        hintFa: 'به نبود علامت ? در یکی از گزینه‌ها دقت کنید.',
      },
      {
        id: 'kt_1_q5',
        questionFa: 'چرا در کدنویسی Kotlin و Jetpack Compose استفاده از val به var ترجیح داده می‌شود؟',
        optionsFa: [
          'چون var در اندروید کار نمی‌کند',
          'چون تغییرناپذیری (Immutability) باگ‌های وضعیت و هم‌زمانی را کاهش می‌دهد',
          'چون val حافظه را دو برابر می‌کند',
          'فقط به دلیل کوتاه‌تر بودن خط کد',
        ],
        correctIndex: 1,
        explanationFa: 'داده‌های تغییرناپذیر در معماری اندروید و Compose باعث رندر قابل پیش‌بینی و کد امن‌تر می‌شوند.',
        hintFa: 'امنیت بیشتر State.',
      },
    ],
  },
  {
    id: 'kotlin_lvl_collections',
    regionId: 'kotlin_valley',
    orderIndex: 2,
    contentVersion: 3,
    difficulty: 'medium',
    unitNumber: 5,
    unitTitleFa: 'واحد ۵ · دره Kotlin و Android',
    nodeType: 'lesson',
    prerequisiteLevelIds: ['kotlin_lvl_1'],
    whyLearnFa:
      'پیش از ورود به شرط‌های پیشرفته و UI اندروید، باید بتوانید با if/else، حلقه for، لیست‌ها، data class و لامبداها مدل داده اپ بسازید.',
    unlocksNextFa: 'توابع با مقدار پیش‌فرض و عبارت when',
    titleFa: 'کنترل جریان، لیست‌ها و Data Class در Kotlin',
    titleEn: 'Control Flow, Collections & Data Classes',
    xpReward: 85,
    estimatedMinutes: 5,
    lesson: {
      titleFa: 'ساختارهای تکرار، لیست، Lambda و data class',
      titleEn: 'Loops, Collections, Lambdas & Data Classes',
      summaryFa:
        'در Kotlin می‌توان لیست غیرقابل‌تغییر را با listOf ساخت، مدل‌های داده را در یک خط با data class تعریف کرد و با لامبدا روی آرایه‌ها filter/map زد.',
      bodyFa:
        'ساختار شرطی if/else در Kotlin شبیه یک عبارت (Expression) عمل می‌کند و می‌تواند مستقیم مقدار برگرداند. برای پیمایش روی بازه‌ها یا لیست‌ها از حلقه for (item in items) استفاده می‌کنیم. مجموعه‌ها در Kotlin به‌صورت پیش‌فرض فقط‌خواندنی هستند (listOf) و برای نسخه تغییرپذیر از mutableListOf کمک می‌گیریم. روی لیست‌ها می‌توانید با لامبداها مثل JavaScript متدهای filter { it > 50 } و map { ... } را اجرا کنید؛ در لامبداهای تک‌پارامتری نام پیش‌فرض it آماده است. همچنین برای مدل‌سازی داده‌های اپ (مثل مدل درس یا کاربر) یک data class می‌نویسیم که خودش متدهای equals و toString را خودکار تولید می‌کند.',
      keyTakeawayFa:
        'listOf لیست امن فقط‌خواندنی می‌سازد، data class مدل داده تمیز می‌سازد و در لامبداهای تک‌پارامتری Kotlin می‌توان از it استفاده کرد.',
      codeLanguage: 'kotlin',
      codeSnippet: `data class Level(val title: String, val xp: Int)

val levels = listOf(Level("HTML", 50), Level("Kotlin", 90))
val hardOnes = levels.filter { it.xp >= 80 }

for (lvl in hardOnes) {
  val label = if (lvl.xp >= 90) "ویژه" else "عادی"
  println("\${lvl.title}: $label")
}`,
      commonMistakeTitleFa: 'اشتباه رایج: تلاش برای افزودن آیتم با .add() به listOf',
      commonMistakeExplainFa:
        'listOf یک لیست فقط‌خواندنی (Read-only) است؛ اگر قصد اضافه یا حذف کردن آیتم دارید باید از mutableListOf استفاده کنید.',
    },
    interactiveExercises: [
      {
        kind: 'predict_output',
        id: 'ex_kt_col_easy_predict',
        difficulty: 'easy',
        conceptId: 'concept_kotlin_collections',
        conceptTitleFa: 'کار با listOf و filter و it',
        promptFa: 'گام ۱ (آسان): خروجی کد Kotlin زیر چه لیستی خواهد بود؟',
        hintFa: 'در لامبدای تک‌پارامتری Kotlin، کلمه it نماینده هر عضو در حال بررسی است.',
        codeLanguage: 'kotlin',
        code: 'val scores = listOf(20, 75, 95)\nval passed = scores.filter { it >= 70 }\nprintln(passed)',
        options: [
          { label: '[75, 95]', isCode: true },
          {
            label: '[20, 75, 95]',
            misconceptionFa: '۲۰ شرط بزرگ‌تر یا مساوی ۷۰ را برآورده نمی‌کند و فیلتر می‌شود.',
          },
          {
            label: '2',
            misconceptionFa: 'متد filter لیست اعضای قبول‌شده را برمی‌گرداند، نه تعدادشان را.',
          },
        ],
        correctIndex: 0,
        successExplanationFa: 'عالی! اعضای ۷۵ و ۹۵ شرط it >= 70 را دارند و در لیست جدید قرار می‌گیرند.',
        repairQuestionFa: 'در یک لامبدای تک‌پارامتری Kotlin، نام پیش‌فرض برای ارجاع به هر عضو چیست؟',
        repairOptionsFa: ['this', 'it', 'self'],
        repairCorrectIndex: 1,
        simplerExampleCode: 'listOf(5, 12).filter { it > 10 }',
      },
      {
        kind: 'fill_blank',
        id: 'ex_kt_col_med_fill',
        difficulty: 'medium',
        conceptId: 'concept_kotlin_collections',
        conceptTitleFa: 'ساخت مدل داده با data class',
        promptFa: 'گام ۲ (متوسط): برای تعریف یک کلاس نگهداری داده کاربر با تولید خودکار equals و copy، کلیدواژه صحیح را قرار دهید:',
        hintFa: 'ترکیب دو کلمه پیش از نام کلاس برای مدل‌های داده در Kotlin.',
        codeLanguage: 'kotlin',
        beforeBlank: '',
        afterBlank: ' User(val name: String, val xp: Int)',
        tokens: ['struct', 'data class', 'object', 'record'],
        correctToken: 'data class',
        tokenMisconceptions: {
          struct: 'کلمه struct مربوط به زبان‌هایی مثل C و Swift است.',
          object: 'object در Kotlin برای ساخت نمونه یکتا (Singleton) است و پارامتر سازنده نمی‌گیرد.',
          record: 'کلمه record در جاوا جدید استفاده می‌شود، نه Kotlin.',
        },
        successExplanationFa: 'دقیقاً! data class در یک خط مدل کامل داده اندروید را می‌سازد.',
        repairQuestionFa: 'ویژگی اصلی data class در Kotlin چیست؟',
        repairOptionsFa: [
          'تولید خودکار متدهای equals و toString و copy برای مدل داده',
          'تبدیل خودکار کد به HTML',
          'ممنوع کردن استفاده از val',
        ],
        repairCorrectIndex: 0,
        simplerExampleCode: 'data class Badge(val id: String, val title: String)',
      },
      {
        kind: 'order_lines',
        id: 'ex_kt_col_hard_order',
        difficulty: 'hard',
        conceptId: 'concept_kotlin_collections',
        conceptTitleFa: 'پیمایش لیست با حلقه for و شرط',
        promptFa: 'گام ۳ (چالشی): خطوط را طوری بچینید که لیست بسازیم و اعضای بالای ۵۰ امتیاز را در حلقه چاپ کنیم:',
        hintFa: 'ابتدا تعریف لیست، سپس شروع حلقه، بعد شرط بررسی و چاپ، و در پایان بستن آکولاد.',
        codeLanguage: 'kotlin',
        correctOrder: [
          'val points = listOf(40, 80)',
          'for (p in points) {',
          '  if (p > 50) println(p)',
          '}',
        ],
        orderMisconceptionFa:
          'ابتدا لیست points باید تعریف شود، سپس حلقه for روی آن پیمایش کند و شرط داخل بدنه حلقه قرار بگیرد.',
        initialScrambled: [
          '  if (p > 50) println(p)',
          'for (p in points) {',
          '}',
          'val points = listOf(40, 80)',
        ],
        successExplanationFa: 'فوق‌العاده! آماده تسلط بر توابع و عبارت when هستید.',
        repairQuestionFa: 'کدام دستور برای پیمایش تک‌تک اعضای یک لیست در Kotlin صحیح است؟',
        repairOptionsFa: ['for (x in list)', 'foreach (x : list)', 'loop x in list'],
        repairCorrectIndex: 0,
        simplerExampleCode: 'for (n in listOf(1, 2)) {\n  println(n)\n}',
      },
    ],
    questions: [
      {
        id: 'kt_col_q1',
        questionFa: 'فرق اصلی listOf با mutableListOf در Kotlin چیست؟',
        optionsFa: [
          'listOf فقط‌خواندنی است اما به mutableListOf می‌توان آیتم اضافه یا کم کرد',
          'mutableListOf فقط رشته می‌گیرد',
          'listOf سریع‌تر حذف می‌کند',
          'تفاوتی ندارند',
        ],
        correctIndex: 0,
        explanationFa: 'برای ایمنی بیشتر، مجموعه‌های پیش‌فرض Kotlin غیرقابل‌تغییرند مگر با کلمه mutable ساخته شوند.',
        hintFa: 'قابلیت تغییر یا اضافه‌کردن عضو.',
      },
      {
        id: 'kt_col_q2',
        questionFa: 'در کد listOf(1, 2, 3).map { it * 2 } کلمه it چیست؟',
        optionsFa: [
          'نام متغیر حلقه برای کل برنامه',
          'نام پیش‌فرض پارامتر ورودی در لامبدای تک‌پارامتری',
          'یک نوع داده عددی',
          'خطای کامپایل',
        ],
        correctIndex: 1,
        explanationFa: 'هرگاه یک Lambda فقط یک ورودی داشته باشد، Kotlin بدون نیاز به نام‌گذاری آن را در اختیار it می‌گذارد.',
        hintFa: 'پارامتر ضمنی تک‌آرگومانی در Lambda.',
      },
      {
        id: 'kt_col_q3',
        questionFa: 'مزیت تعریف یک مدل با data class در Kotlin چیست؟',
        optionsFa: [
          'نیازی به فیلد ندارد',
          'خودکار متدهای کاربردی مثل copy و equals و toString را می‌سازد',
          'فقط در پایگاه داده کار می‌کند',
          'حافظه برنامه را صفر می‌کند',
        ],
        correctIndex: 1,
        explanationFa: 'data class برای نگه‌داری داده‌ها طراحی شده و کدهای تکراری را خودکار می‌سازد.',
        hintFa: 'کدهای خودکار مدل داده.',
      },
      {
        id: 'kt_col_q4',
        questionFa: 'در Kotlin آرایش val status = if (xp > 0) "فعال" else "خاموش" معتبر است؟',
        optionsFa: [
          'بله، چون if در Kotlin می‌تواند مقدار برگرداند',
          'خیر، if مقدار برنمی‌گرداند',
          'فقط با سه‌نقطه مجاز است',
          'فقط داخل حلقه مجاز است',
        ],
        correctIndex: 0,
        explanationFa: 'در Kotlin عبارت شرطی if یک Expression است و نتیجه شاخه برگزیده را مستقیم برمی‌گرداند.',
        hintFa: 'if به عنوان Expression.',
      },
      {
        id: 'kt_col_q5',
        questionFa: 'برای پیمایش اعداد ۱ تا ۵ در یک حلقه for کدام عبارت در Kotlin استاندارد است؟',
        optionsFa: [
          'for (i = 1; i <= 5; i++)',
          'for (i in 1..5)',
          'for i to 5',
          'each (1..5)',
        ],
        correctIndex: 1,
        explanationFa: 'عملگر .. در Kotlin بازه بسته (شامل هر دو سر بازه) می‌سازد و با in پیمایش می‌شود.',
        hintFa: 'استفاده از in و .. در Kotlin.',
      },
    ],
  },
  {
    id: 'kotlin_lvl_2',
    regionId: 'kotlin_valley',
    orderIndex: 3,
    contentVersion: 3,
    difficulty: 'medium',
    unitNumber: 5,
    unitTitleFa: 'واحد ۵ · دره Kotlin و Android',
    nodeType: 'lesson',
    prerequisiteLevelIds: ['kotlin_lvl_collections'],
    whyLearnFa:
      'توابع در Kotlin با fun و قابلیت مقدار پیش‌فرض پارامتر (Default Argument) تعریف می‌شوند و عبارت when تصمیم‌گیری چندحالته را بسیار تمیز می‌کند.',
    unlocksNextFa: 'مبانی Jetpack Compose و چیدمان رابط اندروید',
    titleFa: 'توابع fun، مقدار پیش‌فرض و عبارت when',
    titleEn: 'Functions, Default Arguments & when',
    xpReward: 90,
    estimatedMinutes: 5,
    lesson: {
      titleFa: 'توابع با Default Argument و تصمیم‌گیری چندشاخه با when',
      titleEn: 'Functions with Defaults & when Branching',
      summaryFa:
        'در Kotlin توابع با fun تعریف می‌شوند، پارامترها می‌توانند مقدار پیش‌فرض داشته باشند و عبارت when تمام حالت‌ها را با فلش -> بررسی می‌کند.',
      bodyFa:
        'در Kotlin توابع با کلیدواژه fun ساخته می‌شوند و می‌توانند نوع خروجی را بعد از دو نقطه مشخص کنند (مثل fun greet(name: String): String). یکی از امکانات بسیار کاربردی Kotlin قابلیت Default Argument است؛ یعنی می‌توانید بنویسید fun greet(name: String = "کاربر") تا اگر هنگام صدا زدن تابع آرگومانی ارسال نشد، مقدار پیش‌فرض "کاربر" به کار برود. همچنین برای مقایسه چند شرط مختلف، ساختار when بسیار خوانا و قدرتمند است: شاخه‌ها از بالا به پایین بررسی می‌شوند و به محض تطابق اولین شاخه، فقط همان اجرا می‌شود و دیگر شاخه‌ها نادیده گرفته می‌شوند. وقتی مقدار when در یک متغیر یا return ذخیره می‌شود، نوشتن شاخه else در پایان برای پوشش تمام حالت‌های باقی‌مانده الزامی است.',
      keyTakeawayFa:
        'Default Argument نیاز به نوشتن توابع تکراری را از بین می‌برد؛ when یک Expression است و هنگام بازگشت مقدار به else نیاز دارد.',
      codeLanguage: 'kotlin',
      codeSnippet: `fun greet(name: String = "کاشف"): String = "سلام $name!"

fun rankLabel(xp: Int): String {
  return when {
    xp >= 500 -> "استاد"
    xp >= 150 -> "کدنویس"
    else -> "نوآموز"
  }
}`,
      commonMistakeTitleFa: 'اشتباه رایج: فراموش کردن else هنگام برگرداندن مقدار از when',
      commonMistakeExplainFa:
        'وقتی نتیجه when را در یک متغیر یا return می‌گذارید، کامپایلر از شما می‌خواهد تمام حالت‌های ممکن را پوشش دهید که معمولاً با else در انتها انجام می‌شود.',
    },
    interactiveExercises: [
      {
        kind: 'predict_output',
        id: 'ex_kt2_easy_predict',
        difficulty: 'easy',
        conceptId: 'concept_kotlin_control_flow',
        conceptTitleFa: 'خروجی عبارت when',
        promptFa: 'گام ۱ (آسان): اگر score برابر با 85 باشد، خروجی کد زیر چیست؟',
        hintFa: 'شاخه‌های when از بالا به پایین بررسی می‌شوند و با اولین شرط برقرار متوقف می‌شوند.',
        codeLanguage: 'kotlin',
        code: 'val badge = when {\n  score >= 90 -> "طلا"\n  score >= 70 -> "نقره"\n  else -> "برنز"\n}',
        options: [
          {
            label: '"طلا"',
            misconceptionFa: '۸۵ از ۹۰ بزرگ‌تر نیست، پس شاخه اول رد شده و شاخه بعدی بررسی می‌شود.',
          },
          { label: '"نقره"', isCode: true },
          {
            label: '"برنز"',
            misconceptionFa: '۸۵ شرط >= 70 را برآورده می‌کند، بنابراین وارد شاخه else نمی‌شود.',
          },
        ],
        correctIndex: 1,
        successExplanationFa: 'دقیقاً! چون 85 >= 70 درست است، "نقره" برگردانده می‌شود و بقیه شاخه‌ها اجرا نمی‌شوند.',
        repairQuestionFa: 'اگر در when چند شرط هم‌زمان برقرار باشند کدام شاخه اجرا می‌شود؟',
        repairOptionsFa: [
          'همه شاخه‌های برقرار',
          'فقط اولین شاخه برقرار از بالا به پایین',
          'فقط شاخه else',
        ],
        repairCorrectIndex: 1,
        simplerExampleCode: 'when (day) {\n  1 -> "شنبه"\n  else -> "روز دیگر"\n}',
      },
      {
        kind: 'fill_blank',
        id: 'ex_kt2_med_fill',
        difficulty: 'medium',
        conceptId: 'concept_kotlin_control_flow',
        conceptTitleFa: 'تعریف تابع با fun در Kotlin',
        promptFa: 'گام ۲ (متوسط): کلیدواژه استاندارد Kotlin برای تعریف تابع با مقدار پیش‌فرض را انتخاب کنید:',
        hintFa: 'کلیدواژه سه‌حرفی ابتدای توابع در Kotlin.',
        codeLanguage: 'kotlin',
        beforeBlank: '',
        afterBlank: ' greet(name: String = "کاربر"): String = "سلام $name"',
        tokens: ['function', 'def', 'fun', 'val'],
        correctToken: 'fun',
        tokenMisconceptions: {
          function: 'کلمه function مربوط به JavaScript است.',
          def: 'کلمه def مربوط به Python است.',
          val: 'val برای تعریف متغیر ثابت است، نه تابع.',
        },
        successExplanationFa: 'عالی! در Kotlin همه توابع با fun تعریف می‌شوند.',
        repairQuestionFa: 'شکل صحیح تعریف تابع در Kotlin کدام است؟',
        repairOptionsFa: ['function myFunc()', 'def myFunc()', 'fun myFunc()'],
        repairCorrectIndex: 2,
        simplerExampleCode: 'fun add(a: Int, b: Int = 1) = a + b',
      },
      {
        kind: 'order_lines',
        id: 'ex_kt2_hard_order',
        difficulty: 'hard',
        conceptId: 'concept_kotlin_control_flow',
        conceptTitleFa: 'ساخت تابع کامل با when و else',
        promptFa: 'گام ۳ (چالشی): خطوط را برای ساخت یک تابع Kotlin که عدد مرحله را به عنوان فارسی تبدیل کند مرتب کنید:',
        hintFa: 'امضای تابع در بالا قرار می‌گیرد، ساختار شرطی داخل آن شاخه‌ها را پوشش می‌دهد و آکولادهای بسته در انتها جفت می‌شوند.',
        codeLanguage: 'kotlin',
        correctOrder: [
          'fun stageName(step: Int): String {',
          '  return when (step) {',
          '    1 -> "آسان"',
          '    else -> "پیشرفته"',
          '  }',
          '}',
        ],
        orderMisconceptionFa:
          'ابتدا امضای fun می‌آید، سپس return when باز می‌شود، حالت‌های مشخص پیش از شاخه عمومی else نوشته می‌شوند و در پایان بلوک‌ها بسته می‌شوند.',
        initialScrambled: [
          '    else -> "پیشرفته"',
          '  return when (step) {',
          '}',
          'fun stageName(step: Int): String {',
          '    1 -> "آسان"',
          '  }',
        ],
        successExplanationFa: 'فوق‌العاده! سینتکس تمیز Kotlin را عالی پیاده‌سازی کردید.',
        repairQuestionFa: 'کدام شاخه در عبارت when حالت پیش‌فرض بقیه موارد را پوشش می‌دهد؟',
        repairOptionsFa: ['fallback', 'other', 'else'],
        repairCorrectIndex: 2,
        simplerExampleCode: 'when (x) {\n  1 -> "یک"\n  else -> "سایر"\n}',
      },
    ],
    questions: [
      {
        id: 'kt_2_q1',
        questionFa: 'در Kotlin برای تعریف یک تابع از چه کلیدواژه‌ای استفاده می‌شود؟',
        optionsFa: ['function', 'fun', 'func', 'def'],
        correctIndex: 1,
        explanationFa: 'در Kotlin کلیدواژه fun مخفف Function است.',
        hintFa: 'سه حرف اول Function.',
      },
      {
        id: 'kt_2_q2',
        questionFa: 'چرا در پایان شاخه‌های عبارت when دیگر نیازی به شکستن دستی اجرای شاخه نیست؟',
        optionsFa: [
          'چون when به‌صورت خودکار پس از اولین شاخه منطبق متوقف می‌شود',
          'چون همه شاخه‌ها با هم اجرا می‌شوند',
          'چون فقط برای اعداد ۱ تا ۳ کار می‌کند',
          'چون فقط در حالت خطا اجرا می‌شود',
        ],
        correctIndex: 0,
        explanationFa: 'برخلاف ساختارهای قدیمی‌تر، هر شاخه when در Kotlin به‌طور پیش‌فرض ایزوله است و سرریز نمی‌کند.',
        hintFa: 'تنها یک شاخه منطبق اجرا می‌شود.',
      },
      {
        id: 'kt_2_q3',
        questionFa: 'در عبارت when کدام کلیدواژه برای پوشش تمام حالت‌های باقی‌مانده به کار می‌رود؟',
        optionsFa: ['fallback', 'otherwise', 'else', 'any'],
        correctIndex: 2,
        explanationFa: 'حالت پیش‌فرض در when با کلمه else مشخص می‌شود.',
        hintFa: 'همان کلمه بخش دوم دستور شرطی if.',
      },
      {
        id: 'kt_2_q4',
        questionFa: 'ویژگی Default Argument در تعریف توابع Kotlin یعنی چه؟',
        optionsFa: [
          'می‌توان برای پارامتر تابع مقدار پیش‌فرض گذاشت تا در صورت ارسال نشدن به کار برود',
          'تابع هیچ ورودی نمی‌گیرد',
          'تابع فقط عدد صحیح برمی‌گرداند',
          'تابع همیشه مقدار null برمی‌گرداند',
        ],
        correctIndex: 0,
        explanationFa: 'مثلاً fun greet(name: String = "کاربر") باعث می‌شود فراخوانی greet() هم معتبر باشد.',
        hintFa: 'مقدار پیش‌فرض برای پارامتر تابع.',
      },
      {
        id: 'kt_2_q5',
        questionFa: 'چه زمانی کامپایلر Kotlin در return when خطا می‌دهد؟',
        optionsFa: [
          'وقتی شاخه else وجود نداشته باشد و تمام حالت‌های ورودی پوشش داده نشده باشند',
          'وقتی فقط ۲ شاخه داشته باشد',
          'وقتی از اعداد صحیح استفاده شود',
          'هرگز خطا نمی‌دهد',
        ],
        correctIndex: 0,
        explanationFa: 'برای برگرداندن مقدار از when، عبارت باید Exhaustive باشد و هر ورودی ممکنی پاسخ داشته باشد.',
        hintFa: 'وقتی یک حالت بدون مقدار خروجی بماند.',
      },
    ],
  },
  {
    id: 'kotlin_lvl_3',
    regionId: 'kotlin_valley',
    orderIndex: 4,
    contentVersion: 3,
    difficulty: 'hard',
    unitNumber: 5,
    unitTitleFa: 'واحد ۵ · دره Kotlin و Android',
    nodeType: 'milestone',
    prerequisiteLevelIds: ['kotlin_lvl_2'],
    whyLearnFa:
      'اپلیکیشن‌های مدرن اندروید با Jetpack Compose ساخته می‌شوند؛ اینجا با @Composable، چیدمان Column/Row/Modifier، لیست LazyColumn، و Activity/setContent آشنا می‌شوید.',
    unlocksNextFa: 'بندر Git و ابزارها',
    titleFa: 'مبانی Jetpack Compose، چیدمان و State',
    titleEn: 'Jetpack Compose Layouts & State',
    xpReward: 105,
    estimatedMinutes: 6,
    lesson: {
      titleFa: 'ساخت UI بومی اندروید با @Composable و Modifier',
      titleEn: 'Declarative Android UI with Compose',
      summaryFa:
        'صفحه اندروید در Activity با setContent { ... } و توابع @Composable ساخته می‌شود؛ عناصر با Column، Row، Box، LazyColumn و Modifier چیده می‌شوند.',
      bodyFa:
        'در Jetpack Compose رابط کاربری به‌جای فایل XML مستقیم با توابع @Composable نوشته می‌شود و نقطه شروع نمایش آن در اندروید متد setContent { ... } درون Activity است. برای چیدمان عناصر در صفحه سه ظرف اصلی داریم: Column عناصر را عمودی زیر هم، Row افقی کنار هم و Box روی هم قرار می‌دهد؛ برای لیست‌های طولانی اسکرول‌دار نیز به‌جای Column از LazyColumn استفاده می‌کنیم تا فقط ردیف‌های دیدنی ساخته شوند. ظاهر، فاصله و ابعاد هر کامپوننت با پارامتر modifier = Modifier.padding(16.dp) تنظیم می‌شود. برای حفظ وضعیت هنگام بازرندر صفحه (Recomposition) از var xp by remember { mutableStateOf(0) } استفاده می‌کنیم که استفاده از سینتکس by نیازمند import توابع getValue و setValue از بسته androidx.compose.runtime است.',
      keyTakeawayFa:
        '@Composable برای توابع UI، ستون/ردیف با Column و Row، فاصله با Modifier.padding و حفظ وضعیت با remember + mutableStateOf انجام می‌شود.',
      codeLanguage: 'kotlin',
      codeSnippet: `import androidx.compose.runtime.getValue
import androidx.compose.runtime.setValue

// در Activity: setContent { XpCard() }
@Composable
fun XpCard() {
  var xp by remember { mutableStateOf(0) }
  Column(modifier = Modifier.padding(16.dp)) {
    Text("امتیاز: $xp")
    Button(onClick = { xp += 10 }) { Text("افزایش") }
  }
}`,
      commonMistakeTitleFa: 'اشتباه رایج: فراموشی remember یا استفاده نکردن از LazyColumn در لیست بلند',
      commonMistakeExplainFa:
        'بدون remember با هر تغییر و Recomposition مقدار State صفر می‌شود؛ همچنین گذاشتن صدها آیتم داخل Column بدون اسکرول کارایی را کاهش می‌دهد.',
    },
    interactiveExercises: [
      {
        kind: 'predict_output',
        id: 'ex_kt3_easy_predict',
        difficulty: 'easy',
        conceptId: 'concept_kotlin_compose',
        conceptTitleFa: 'به‌روزرسانی دکمه در Jetpack Compose',
        promptFa: 'گام ۱ (آسان): اگر کاربر ۲ بار روی دکمه زیر کلیک کند، متن نمایش‌داده‌شده چیست؟',
        hintFa: 'مقدار اولیه صفر است و هر کلیک ۱۰ واحد به State اضافه کرده و UI را بازرندر می‌کند.',
        codeLanguage: 'kotlin',
        code: 'var xp by remember { mutableStateOf(0) }\nButton(onClick = { xp += 10 }) {\n  Text("امتیاز: $xp")\n}',
        options: [
          {
            label: 'امتیاز: 0',
            misconceptionFa: 'تغییر mutableStateOf باعث Recomposition می‌شود و متن با مقدار جدید آپدیت می‌شود.',
          },
          {
            label: 'امتیاز: 10',
            misconceptionFa: 'با ۲ بار کلیک، ۱۰ + ۱۰ برابر ۲۰ می‌شود.',
          },
          { label: 'امتیاز: 20' },
        ],
        correctIndex: 2,
        successExplanationFa: 'دقیقاً! Compose با تغییر State به‌صورت خودکار متن دکمه را بازرندر می‌کند.',
        repairQuestionFa: 'نام فرآیند بازرندر خودکار رابط کاربری پس از تغییر State در Compose چیست؟',
        repairOptionsFa: ['Compilation', 'Recomposition', 'Inflation'],
        repairCorrectIndex: 1,
        simplerExampleCode: 'var count by remember { mutableStateOf(0) }',
      },
      {
        kind: 'fill_blank',
        id: 'ex_kt3_med_fill',
        difficulty: 'medium',
        conceptId: 'concept_kotlin_compose',
        conceptTitleFa: 'حفظ مقدار وضعیت بین Recompositionها',
        promptFa: 'گام ۲ (متوسط): برای اینکه مقدار State هنگام بازرندر صفحه ریست نشود، داخل کدام تابع قرارش می‌دهیم؟',
        hintFa: 'تابعی که مقدار را بین اجرای مجددهای Composable در حافظه نگه می‌دارد.',
        codeLanguage: 'kotlin',
        beforeBlank: 'var step by ',
        afterBlank: ' { mutableStateOf(1) }',
        tokens: ['launch', 'remember', 'apply', 'also'],
        correctToken: 'remember',
        tokenMisconceptions: {
          launch: 'launch برای اجرای هم‌زمان Coroutine است.',
          apply: 'apply تابع کمکی پیکربندی شیء است.',
          also: 'also برای کارهای جانبی روی یک شیء است و State را بین رندرها نگه نمی‌دارد.',
        },
        successExplanationFa: 'عالی! remember مقدار را در حافظه کامپوزیشن حفظ می‌کند.',
        repairQuestionFa: 'بدون remember در Jetpack Compose چه مشکلی رخ می‌دهد؟',
        repairOptionsFa: [
          'مقدار State در هر رندر مجدد به مقدار اولیه برمی‌گردد',
          'برنامه بدون مشکل کار می‌کند',
          'فونت صفحه عوض می‌شود',
        ],
        repairCorrectIndex: 0,
        simplerExampleCode: 'val state = remember { mutableStateOf(false) }',
      },
      {
        kind: 'find_bug',
        id: 'ex_kt3_hard_bug',
        difficulty: 'hard',
        conceptId: 'concept_kotlin_compose',
        conceptTitleFa: 'تشخیص تابع فاقد @Composable',
        promptFa:
          'گام ۳ (چالشی): این کد کامپایل نمی‌شود چون تابع داخلی Text() از درون یک تابع عادی که حاشیه UI ندارد صدا زده شده است. روی خط تعریف تابع مشکل‌دار کلیک کنید:',
        hintFa: 'کامپوننت‌های Compose فقط از داخل تابعی با ویژگی UI خاص قابل فراخوانی هستند.',
        codeLanguage: 'kotlin',
        lines: [
          'import androidx.compose.material3.Text',
          'fun LessonTitle(title: String) {',
          '  Text(text = title)',
          '}',
        ],
        bugLineIndex: 1,
        lineFeedbackFa: [
          'خط ۱ وارد کردن کتابخانه Text صحیح است.',
          'دقیقاً! این تابع از Text استفاده می‌کند اما حاشیه @Composable بالای سر آن نوشته نشده است.',
          'خود Text(text = title) درست است به شرطی که در تابع Composable صدا زده شود.',
          'بستن آکولاد تابع.',
        ],
        fixedLine: '@Composable fun LessonTitle(title: String) {',
        successExplanationFa: 'تبریک! دره Kotlin و Jetpack Compose را با موفقیت به پایان رساندید.',
        repairQuestionFa: 'هر تابع رابط کاربری در Jetpack Compose باید چه انوتیشنی داشته باشد؟',
        repairOptionsFa: ['@AndroidEntryPoint', '@Serializable', '@Composable'],
        repairCorrectIndex: 2,
        simplerExampleCode: '@Composable\nfun Greeting() { Text("سلام") }',
      },
    ],
    questions: [
      {
        id: 'kt_3_q1',
        questionFa: 'انوتیشن @Composable در Jetpack Compose به کامپایلر چه می‌گوید؟',
        optionsFa: [
          'این تابع فقط روی سرور اجرا می‌شود',
          'این تابع داده‌ها را به رابط کاربری (UI) تبدیل می‌کند',
          'این تابع مخصوص پایگاه داده محلی است',
          'این تابع هرگز اجرا نمی‌شود',
        ],
        correctIndex: 1,
        explanationFa: '@Composable پایه تمام توابع ساخت رابط کاربری در Jetpack Compose است.',
        hintFa: 'تبدیل داده به المان‌های بصری UI.',
      },
      {
        id: 'kt_3_q2',
        questionFa: 'ترکیب remember { mutableStateOf(0) } چه کاری انجام می‌دهد؟',
        optionsFa: [
          'فقط عدد صفر را روی حافظه دیسک می‌نویسد',
          'صفحه را می‌بندد',
          'وضعیت قابل‌تغییری می‌سازد که با تغییر آن UI آپدیت شده و بین رندرها حفظ می‌شود',
          'اتصال اینترنت را بررسی می‌کند',
        ],
        correctIndex: 2,
        explanationFa: 'remember حافظه بین رندرها و mutableStateOf واکنش‌گرایی تغییرات را فراهم می‌کنند.',
        hintFa: 'حفظ State در Recomposition.',
      },
      {
        id: 'kt_3_q3',
        questionFa: 'کدام کامپوننت در Compose عناصر را به صورت عمودی زیر هم می‌چیند؟',
        optionsFa: ['Row', 'Column', 'Box', 'Spacer'],
        correctIndex: 1,
        explanationFa: 'Column عناصر را عمودی، Row افقی و Box روی هم قرار می‌دهد.',
        hintFa: 'چیدمان ستونی و عمودی.',
      },
      {
        id: 'kt_3_q4',
        questionFa: 'برای دادن padding یا اندازه به کامپوننت‌ها در Compose از چه پارامتری استفاده می‌کنیم؟',
        optionsFa: [
          'style = "padding: 16px"',
          'css = "p-4"',
          'modifier = Modifier.padding(16.dp)',
          'layout = Margin(16)',
        ],
        correctIndex: 2,
        explanationFa: 'شیء Modifier مسئول تزیین، فاصله‌گذاری، کلیک و ابعاد کامپوننت‌ها در Compose است.',
        hintFa: 'کلیدواژه Modifier در اندروید.',
      },
      {
        id: 'kt_3_q5',
        questionFa: 'برای نمایش لیست بلند و اسکرول‌دار بدون ساخت هم‌زمان همه آیتم‌ها در حافظه از کدام کامپوننت استفاده می‌کنیم؟',
        optionsFa: ['LazyColumn', 'Box', 'Spacer', 'Surface'],
        correctIndex: 0,
        explanationFa: 'LazyColumn فقط آیتم‌های قابل‌مشاهده روی صفحه را می‌سازد و برای لیست‌های بلند بهینه است.',
        hintFa: 'نسخه تنبل و اسکرول‌دار Column.',
      },
    ],
  },

  // =========================================================================
  // UNIT 6: GIT HARBOR (3 Levels: Easy -> Medium -> Hard)
  // =========================================================================
  {
    id: 'git_lvl_1',
    regionId: 'git_harbor',
    orderIndex: 1,
    contentVersion: 3,
    difficulty: 'easy',
    unitNumber: 6,
    unitTitleFa: 'واحد ۶ · بندر Git و ابزارها',
    nodeType: 'lesson',
    prerequisiteLevelIds: ['kotlin_lvl_3'],
    whyLearnFa:
      'قبل از ذخیره نسخه‌های کد، یاد می‌گیرید چطور مخزن را با init بسازید یا با clone دریافت کنید، فایل‌های محرمانه را در .gitignore پنهان کنید و با status و add تغییرات را آماده ثبت کنید.',
    unlocksNextFa: 'بررسی تفاوت (diff)، تاریخچه (log)، دریافت (pull) و بازیابی',
    titleFa: 'ساخت مخزن، وضعیت پروژه و git add',
    titleEn: 'Git Init, Clone, Status & Staging',
    xpReward: 70,
    estimatedMinutes: 5,
    lesson: {
      titleFa: 'راه‌اندازی مخزن Git و آماده‌سازی فایل‌ها (Staging)',
      titleEn: 'Initializing & Staging Changes',
      summaryFa:
        'با git init مخزن جدید می‌سازید، با git clone پروژه آماده را دریافت می‌کنید، در .gitignore فایل‌های محرمانه را مستثنی می‌کنید و با git add فایل‌ها را Stage می‌کنید.',
      bodyFa:
        'برای شروع ردیابی نسخه‌ها در یک پوشه جدید از دستور git init استفاده می‌کنیم تا پوشه پنهان .git ساخته شود. اگر پروژه از قبل روی سروری مثل GitHub قرار دارد، با git clone url آن را روی سیستم خود دانلود می‌کنیم. پیش از ثبت هر فایلی، فایل .gitignore را تنظیم می‌کنیم تا پوشه‌های سنگین مثل node_modules یا فایل‌های محرمانه .env وارد تاریخچه نشوند. سپس دستور git status فهرست فایل‌های تغییرکرده یا جدید را نشان می‌دهد و با git add filename (یا git add . برای همه فایل‌ها) تغییرات دلخواه را به سبد آماده‌سازی (Staging Area) می‌فرستیم تا در Commit بعدی ثبت شوند.',
      keyTakeawayFa:
        'git init برای ساخت مخزن جدید، .gitignore برای مستثنی کردن فایل‌های غیرضروری و git status ← git add برای آماده‌سازی قبل از ثبت است.',
      codeLanguage: 'bash',
      codeSnippet: `git init
# در فایل .gitignore: node_modules/ و .env
git status
git add src/App.tsx`,
      commonMistakeTitleFa: 'اشتباه رایج: فراموش کردن git add یا پوش کردن فایل .env',
      commonMistakeExplainFa:
        'اگر فایلی را Stage نکنید وارد Commit نمی‌شود؛ همچنین نبود .env در .gitignore خطر لو رفتن کلیدهای پروژه را دارد.',
    },
    interactiveExercises: [
      {
        kind: 'predict_output',
        id: 'ex_git1_easy_predict',
        difficulty: 'easy',
        conceptId: 'concept_git_staging',
        conceptTitleFa: 'نقش دستور git status',
        promptFa: 'گام ۱ (آسان): اگر در ترمینال پروژه دستور git status را اجرا کنید چه اتفاقی می‌افتد؟',
        hintFa: 'این دستور فقط گزارش وضعیت می‌دهد و هیچ تغییری روی کدها یا سرور ایجاد نمی‌کند.',
        codeLanguage: 'bash',
        code: 'git status',
        options: [
          {
            label: 'تغییرات شما بلافاصله روی گیت‌هاب آپلود می‌شوند',
            misconceptionFa: 'آپلود روی سرور کار دستور git push است، نه git status.',
          },
          { label: 'فهرست فایل‌های تغییرکرده، جدید و آماده ثبت نمایش داده می‌شود' },
          {
            label: 'تمام کدهای جدید پاک می‌شوند',
            misconceptionFa: 'git status کاملاً امن و فقط‌خواندنی است.',
          },
        ],
        correctIndex: 1,
        successExplanationFa: 'دقیقاً! git status بهترین عادت برای بررسی وضعیت قبل از هر اقدام است.',
        repairQuestionFa: 'کدام دستور تغییرات فعلی پروژه را بدون دست‌کاری فایل‌ها نشان می‌دهد؟',
        repairOptionsFa: ['git push', 'git status', 'git reset --hard'],
        repairCorrectIndex: 1,
        simplerExampleCode: 'git status',
      },
      {
        kind: 'fill_blank',
        id: 'ex_git1_med_fill',
        difficulty: 'medium',
        conceptId: 'concept_git_staging',
        conceptTitleFa: 'انتخاب فایل برای Staging Area',
        promptFa: 'گام ۲ (متوسط): برای اضافه کردن فایل server.ts به سبد آماده‌سازی (Stage) دستور زیر را کامل کنید:',
        hintFa: 'دستوری به معنی افزودن فایل تغییریافته به Staging Area.',
        codeLanguage: 'bash',
        beforeBlank: 'git ',
        afterBlank: ' server.ts',
        tokens: ['push', 'add', 'init', 'clone'],
        correctToken: 'add',
        tokenMisconceptions: {
          push: 'push برای ارسال کامیت‌ها به مخزن ریموت است.',
          init: 'init برای ساخت یک مخزن خالی جدید در پوشه فعلی است.',
          clone: 'clone برای دریافت یک مخزن کامل از آدرس ریموت است.',
        },
        successExplanationFa: 'عالی! دستور git add فایل را آماده ثبت در Commit بعدی می‌کند.',
        repairQuestionFa: 'دستور git add . چه کاری انجام می‌دهد؟',
        repairOptionsFa: [
          'همه فایل‌های تغییریافته پوشه فعلی را Stage می‌کند',
          'فایل‌ها را از کامپیوتر حذف می‌کند',
          'مخزن جدید دانلود می‌کند',
        ],
        repairCorrectIndex: 0,
        simplerExampleCode: 'git add server.ts',
      },
      {
        kind: 'find_bug',
        id: 'ex_git1_hard_bug',
        difficulty: 'hard',
        conceptId: 'concept_git_staging',
        conceptTitleFa: 'پیکربندی امن .gitignore و دانلود مخزن',
        promptFa:
          'گام ۳ (چالشی): یکی از دستورات این اسکریپت راه‌اندازی اشتباه است و به‌جای دریافت پروژه آماده، فقط یک پوشه خالی می‌سازد یا دستور معتبری نیست. روی خط اشتباه کلیک کنید:',
        hintFa: 'آیا برای دریافت مخزن از روی یک URL اینترنتی از init استفاده می‌کنیم؟',
        codeLanguage: 'bash',
        lines: [
          'git init https://github.com/team/codeland.git',
          'echo "node_modules/" >> .gitignore',
          'git status',
          'git add .gitignore',
        ],
        bugLineIndex: 0,
        lineFeedbackFa: [
          'دقیقاً! برای دانلود پروژه از آدرس گیت‌هاب باید از git clone <url> استفاده کنید؛ git init برای ساخت مخزن خالی محلی است.',
          'خط ۲ اضافه کردن پوشه وابستگی‌ها به .gitignore کاملاً درست و ضروری است.',
          'خط ۳ بررسی وضعیت درست است.',
          'خط ۴ اضافه کردن فایل .gitignore به Stage درست است.',
        ],
        fixedLine: 'git clone https://github.com/team/codeland.git',
        successExplanationFa: 'آفرین! تفاوت git init (ساخت مخزن محلی) و git clone (دریافت مخزن موجود) را کاملاً شناختید.',
        repairQuestionFa: 'برای دریافت اولین کپی از یک پروژه آماده در گیت‌هاب چه دستوری می‌زنیم؟',
        repairOptionsFa: ['git init <url>', 'git status <url>', 'git clone <url>'],
        repairCorrectIndex: 2,
        simplerExampleCode: 'git clone https://github.com/user/repo.git',
      },
    ],
    questions: [
      {
        id: 'git_1_q1',
        questionFa: 'دستور git init چه کاری انجام می‌دهد؟',
        optionsFa: [
          'فایل‌ها را به گیت‌هاب می‌فرستد',
          'تاریخچه پروژه را پاک می‌کند',
          'یک مخزن Git جدید در پوشه فعلی می‌سازد',
          'تغییرات تیم را دانلود می‌کند',
        ],
        correctIndex: 2,
        explanationFa: 'git init پوشه پنهان .git را برای شروع ردیابی نسخه‌ها در پوشه فعلی ایجاد می‌کند.',
        hintFa: 'شروع یک مخزن تازه از صفر.',
      },
      {
        id: 'git_1_q2',
        questionFa: 'Staging Area در Git یعنی چه؟',
        optionsFa: [
          'سرور ابری گیت‌هاب',
          'محل آماده‌سازی فایل‌هایی که قرار است در Commit بعدی ثبت شوند',
          'سطل زباله سیستم‌عامل',
          'بخش تنظیمات فونت ویرایشگر',
        ],
        correctIndex: 1,
        explanationFa: 'Staging اجازه می‌دهد فقط فایل‌های مرتبط و بررسی‌شده را در یک Commit قرار دهید.',
        hintFa: 'مرحله میانی بین ویرایش فایل و Commit.',
      },
      {
        id: 'git_1_q3',
        questionFa: 'کدام دستور فقط وضعیت تغییرات فعلی را نمایش می‌دهد؟',
        optionsFa: ['git status', 'git commit', 'git merge', 'git push'],
        correctIndex: 0,
        explanationFa: 'git status فایل‌های تغییرکرده، ردیابی‌نشده و آماده ثبت را نمایش می‌دهد.',
        hintFa: 'بررسی وضعیت فعلی فایل‌ها.',
      },
      {
        id: 'git_1_q4',
        questionFa: 'فرق git add app.ts با git add . چیست؟',
        optionsFa: [
          'تفاوتی ندارند',
          'دومی کدهای پوشه را پاک می‌کند',
          'اولی به سرور می‌فرستد',
          'اولی فقط app.ts و دومی تمام تغییرات پوشه جاری را Stage می‌کند',
        ],
        correctIndex: 3,
        explanationFa: 'نقطه (.) به تمام فایل‌های تغییریافته در مسیر جاری اشاره دارد.',
        hintFa: 'انتخاب تک‌فایل در برابر همه فایل‌ها.',
      },
      {
        id: 'git_1_q5',
        questionFa: 'فایل .gitignore برای چه منظوری ساخته می‌شود؟',
        optionsFa: [
          'حذف کل مخزن Git',
          'معرفی پوشه‌ها و فایل‌هایی (مثل node_modules و .env) که نباید وارد Git شوند',
          'اجرای خودکار تست‌های پروژه',
          'ساخت یک شاخه جدید',
        ],
        correctIndex: 1,
        explanationFa: '.gitignore جلوی ذخیره شدن فایل‌های سنگین، موقت یا محرمانه در تاریخچه مخزن را می‌گیرد.',
        hintFa: 'نادیده گرفتن فایل‌های غیرضروری یا حساس.',
      },
    ],
  },
  {
    id: 'git_lvl_history',
    regionId: 'git_harbor',
    orderIndex: 2,
    contentVersion: 3,
    difficulty: 'medium',
    unitNumber: 6,
    unitTitleFa: 'واحد ۶ · بندر Git و ابزارها',
    nodeType: 'lesson',
    prerequisiteLevelIds: ['git_lvl_1'],
    whyLearnFa:
      'در کار روزانه برنامه‌نویسی باید بتوانید تغییر خط‌ها را با diff ببینید، تاریخچه را با log بخوانید، تغییر اشتباه را با restore برگردانید و با remote/pull پروژه را همگام کنید.',
    unlocksNextFa: 'چرخه کامل Commit، شاخه‌سازی و رفع تداخل (Merge)',
    titleFa: 'تاریخچه (log)، مقایسه (diff) و همگام‌سازی (pull)',
    titleEn: 'Inspecting History, Diffs, Undo & Pull',
    xpReward: 75,
    estimatedMinutes: 5,
    lesson: {
      titleFa: 'مرور تاریخچه، بررسی تغییرات و همگام‌سازی با ریموت',
      titleEn: 'Diff, Log, Restore & Remote Pull',
      summaryFa:
        'پیش از ثبت با git diff تغییرات خط‌به‌خط را می‌بینید، با git log تاریخچه را می‌خوانید، با git restore فایل خراب‌شده را برمی‌گردانید و با git pull کدهای تازه سرور را می‌گیرید.',
      bodyFa:
        'وقتی فایل‌های زیادی ویرایش کرده‌اید، دستور git diff خطوط اضافه‌شده و حذف‌شده را دقیق نمایش می‌دهد تا پیش از Stage کردن از درستی کد مطمئن شوید. اگر فایلی را به‌اشتباه تغییر داده‌اید و هنوز Commit نکرده‌اید، با git restore filename می‌توانید آن را به آخرین وضعیت ثبت‌شده برگردانید. برای دیدن لیست Commitهای قبلی همراه با نویسنده و پیام هر تغییر از git log استفاده می‌کنیم. همچنین در پروژه‌های تیمی، اتصال به سرور از طریق مخزن راه‌دور (git remote -v برای مشاهده) برقرار می‌شود و پیش از شروع کار تازه، با git pull تغییرات هم‌تیمی‌ها را از سرور دریافت و با پروژه خود همگام می‌کنیم.',
      keyTakeawayFa:
        'diff تغییرات خط‌به‌خط، log تاریخچه ثبت‌ها، restore بازگردانی فایل تغییریافته و pull دریافت آخرین تغییرات سرور است.',
      codeLanguage: 'bash',
      codeSnippet: `git diff
git restore broken.ts
git log --oneline -n 5
git remote -v
git pull origin main`,
      commonMistakeTitleFa: 'اشتباه رایج: شروع کار جدید روی کد قدیمی بدون git pull',
      commonMistakeExplainFa:
        'اگر قبل از شروع کدنویسی تغییرات هم‌تیمی‌ها را با git pull نگیرید، هنگام ارسال کد با تداخل‌ها و اختلاف‌های غیرمنتظره روبه‌رو می‌شوید.',
    },
    interactiveExercises: [
      {
        kind: 'predict_output',
        id: 'ex_git_hist_easy_predict',
        difficulty: 'easy',
        conceptId: 'concept_git_history_sync',
        conceptTitleFa: 'نقش دستور git log',
        promptFa: 'گام ۱ (آسان): اجرای دستور git log --oneline چه خروجی به شما نمایش می‌دهد؟',
        hintFa: 'کلمه log به معنی گزارش تاریخچه تغییرات ثبت‌شده در مخزن است.',
        codeLanguage: 'bash',
        code: 'git log --oneline',
        options: [
          {
            label: 'فهرست رمزهای عبور و کلیدهای مخفی سرور',
            misconceptionFa: 'git log فقط تاریخچه پیام‌ها و شناسه‌های Commit را نشان می‌دهد.',
          },
          { label: 'فهرست فشرده Commitهای قبلی همراه با شناسه کوتاه و پیام هر تغییر' },
          {
            label: 'فهرست پکیج‌های نصب‌شده روی سیستم‌عامل',
            misconceptionFa: 'این کار مربوط به مدیر پکیج است نه کنترل نسخه Git.',
          },
        ],
        correctIndex: 1,
        successExplanationFa: 'دقیقاً! git log --oneline تاریخچه کامیت‌ها را خلاصه و تمیز نمایش می‌دهد.',
        repairQuestionFa: 'کدام دستور تاریخچه Commitهای ثبت‌شده را نشان می‌دهد؟',
        repairOptionsFa: ['git log', 'git init', 'git add'],
        repairCorrectIndex: 0,
        simplerExampleCode: 'git log -n 3',
      },
      {
        kind: 'fill_blank',
        id: 'ex_git_hist_med_fill',
        difficulty: 'medium',
        conceptId: 'concept_git_history_sync',
        conceptTitleFa: 'بازگردانی تغییرات ناخواسته با restore',
        promptFa: 'گام ۲ (متوسط): فایل app.ts را به‌اشتباه تغییر داده‌اید و هنوز Commit نکرده‌اید؛ برای برگرداندن آن به آخرین حالت سالم چه دستوری می‌نویسید؟',
        hintFa: 'دستور جدید و خوانای Git به معنی «بازگردانی» وضعیت یک فایل.',
        codeLanguage: 'bash',
        beforeBlank: 'git ',
        afterBlank: ' src/app.ts',
        tokens: ['push', 'restore', 'clone', 'remote'],
        correctToken: 'restore',
        tokenMisconceptions: {
          push: 'push تغییرات ثبت‌شده را به سرور می‌فرستد و فایل را به عقب برنمی‌گرداند.',
          clone: 'clone کل مخزن را دوباره از سرور می‌گیرد.',
          remote: 'remote برای مدیریت آدرس سرورهای متصل است.',
        },
        successExplanationFa: 'عالی! git restore فایل را با دقت به آخرین نسخه ثبت‌شده برمی‌گرداند.',
        repairQuestionFa: 'دستور git restore src/app.ts چه کاری انجام می‌دهد؟',
        repairOptionsFa: [
          'فایل را به سرور ارسال می‌کند',
          'تغییرات ثبت‌نشده فایل را لغو کرده و به آخرین Commit برمی‌گرداند',
          'نام فایل را تغییر می‌دهد',
        ],
        repairCorrectIndex: 1,
        simplerExampleCode: 'git restore README.md',
      },
      {
        kind: 'order_lines',
        id: 'ex_git_hist_hard_order',
        difficulty: 'hard',
        conceptId: 'concept_git_history_sync',
        conceptTitleFa: 'بررسی تفاوت، بازگردانی و دریافت تغییرات سرور',
        promptFa:
          'گام ۳ (چالشی): می‌خواهید آدرس سرور را ببینید، تفاوت کد محلی را بررسی کنید، فایل آزمایشی را به حالت قبل برگردانید و آخرین کد سرور را بگیرید. ترتیب منطقی کدام است؟',
        hintFa: 'اول بررسی آدرس سرور، سپس دیدن تفاوت تغییر، خنثی‌سازی تغییر اشتباه و در نهایت همگام‌سازی با سرور.',
        codeLanguage: 'bash',
        correctOrder: [
          'git remote -v',
          'git diff',
          'git restore temp.txt',
          'git pull origin main',
        ],
        orderMisconceptionFa:
          'پیش از git pull بهتر است تغییرات ناخواسته محلی را با diff بررسی و با restore پاک کنید تا تداخلی رخ ندهد.',
        initialScrambled: [
          'git pull origin main',
          'git diff',
          'git remote -v',
          'git restore temp.txt',
        ],
        successExplanationFa: 'فوق‌العاده! جریان ایمن بررسی و همگام‌سازی با تیم را آموختید.',
        repairQuestionFa: 'کدام دستور خطوط اضافه‌شده و حذف‌شده در فایل‌های تغییرکرده را نشان می‌دهد؟',
        repairOptionsFa: ['git branch', 'git diff', 'git init'],
        repairCorrectIndex: 1,
        simplerExampleCode: 'git diff\ngit pull origin main',
      },
    ],
    questions: [
      {
        id: 'git_hist_q1',
        questionFa: 'دستور git diff چه چیزی را نمایش می‌دهد؟',
        optionsFa: [
          'فهرست شاخه‌های موجود روی سرور',
          'تفاوت خط‌به‌خط تغییرات فعلی نسبت به آخرین نسخه Stage یا Commit شده',
          'تعداد کاربران پروژه',
          'نسخه Node.js نصب‌شده',
        ],
        correctIndex: 1,
        explanationFa: 'با git diff پیش از Stage کردن می‌توانید خط‌به‌خط بررسی کنید چه کدی اضافه یا حذف شده است.',
        hintFa: 'مخفف Difference (تفاوت).',
      },
      {
        id: 'git_hist_q2',
        questionFa: 'دستور git pull چه کاری انجام می‌دهد؟',
        optionsFa: [
          'تغییرات جدید سرور ریموت را دریافت و با شاخه فعلی ادغام می‌کند',
          'کد شما را به سرور می‌فرستد',
          'مخزن را از هارد پاک می‌کند',
          'پیام commit را ویرایش می‌کند',
        ],
        correctIndex: 0,
        explanationFa: 'git pull آخرین تغییرات سرور (fetch) را گرفته و روی شاخه فعلی اعمال (merge) می‌کند.',
        hintFa: 'نقطه مقابل push.',
      },
      {
        id: 'git_hist_q3',
        questionFa: 'دستور git log چه اطلاعاتی نمایش می‌دهد؟',
        optionsFa: [
          'لیست رمزهای عبور وای‌فای',
          'فقط فایل‌های تصویری',
          'تاریخچه Commitهای ثبت‌شده همراه با نام نویسنده، تاریخ و پیام تغییر',
          'تنظیمات کارت گرافیک',
        ],
        correctIndex: 2,
        explanationFa: 'با git log تاریخچه کامل نسخه‌های ثبت‌شده پروژه را مرور می‌کنید.',
        hintFa: 'گزارش تاریخچه ثبت‌ها.',
      },
      {
        id: 'git_hist_q4',
        questionFa: 'دستور git remote -v برای چه منظوری استفاده می‌شود؟',
        optionsFa: [
          'مشاهده آدرس مخازن راه‌دور (مثل origin) که به پروژه متصل هستند',
          'حذف شاخه فعلی',
          'تغییر نام فایل‌ها',
          'بستن ترمینال',
        ],
        correctIndex: 0,
        explanationFa: 'git remote -v نشانی کامل fetch و push مخازن راه‌دور متصل را چاپ می‌کند.',
        hintFa: 'بررسی اتصال پروژه به سرور راه‌دور.',
      },
      {
        id: 'git_hist_q5',
        questionFa: 'برای لغو تغییرات ثبت‌نشده در یک فایل با کمک Git مدرن کدام دستور توصیه می‌شود؟',
        optionsFa: ['git push', 'git restore <file>', 'git init', 'git remote'],
        correctIndex: 1,
        explanationFa: 'دستور git restore فایل تغییریافته را بدون دست زدن به شاخه‌ها به وضعیت قبلی برمی‌گرداند.',
        hintFa: 'کلمه restore یعنی بازگردانی.',
      },
    ],
  },
  {
    id: 'git_lvl_2',
    regionId: 'git_harbor',
    orderIndex: 3,
    contentVersion: 3,
    difficulty: 'hard',
    unitNumber: 6,
    unitTitleFa: 'واحد ۶ · بندر Git و ابزارها',
    nodeType: 'milestone',
    prerequisiteLevelIds: ['git_lvl_history'],
    whyLearnFa:
      'مرحله نهایی Git یعنی ثبت تاریخچه با پیام شفاف (commit)، کار در شاخه (branch)، ادغام ایمن و رفع تداخل (merge conflict) و ارسال نهایی با push.',
    unlocksNextFa: 'آماده ساخت پروژه واقعی و کار تیمی!',
    titleFa: 'چرخه کامل Commit، Branch، Merge و Push',
    titleEn: 'Commits, Branches, Merge Conflicts & Push',
    xpReward: 95,
    estimatedMinutes: 6,
    lesson: {
      titleFa: 'ثبت نسخه، شاخه‌سازی، ادغام و رفع Merge Conflict',
      titleEn: 'Recording History, Branching & Merging',
      summaryFa:
        'با git commit -m یک نقطه ذخیره می‌سازید، با branch/checkout -b موازی کار می‌کنید، با git merge شاخه‌ها را یکی می‌کنید و با git push ارسال می‌کنید.',
      bodyFa:
        'هر Commit یک تصویر کامل و برگشت‌پذیر از وضعیت کد است و باید پیام گویا و کوتاه داشته باشد. در کار حرفه‌ای، هر ویژگی جدید را درون یک شاخه جدا با git checkout -b feat/quiz می‌سازیم تا شاخه اصلی (main) همیشه پایدار و بدون باگ بماند. پس از اتمام کار و تست شاخه جدید، به main برمی‌گردیم و با git merge feat/quiz آن را ادغام می‌کنیم. گاهی دو نفر هم‌زمان یک خط مشترک از یک فایل را تغییر می‌دهند که باعث Merge Conflict می‌شود؛ در این حالت Git محل تداخل را با نشانگرهای <<<<<<< و ======= علامت‌گذاری می‌کند تا خودتان نسخه درست را انتخاب کرده، دوباره add و commit بزنید و در پایان با git push origin main به سرور بفرستید.',
      keyTakeawayFa:
        'چرخه طلایی Git: آماده‌سازی (add) ← ثبت با پیام (commit -m) ← ادغام امن شاخه‌ها (merge) ← ارسال به سرور (push).',
      codeLanguage: 'bash',
      codeSnippet: `git checkout -b feat/quiz
git add .
git commit -m "Add quiz repair flow"
git checkout main
git merge feat/quiz
git push origin main`,
      commonMistakeTitleFa: 'اشتباه رایج: کار مستقیم روی شاخه main یا نادیده گرفتن نشانگرهای Conflict',
      commonMistakeExplainFa:
        'اگر هنگام Merge Conflict نشانگرهای <<<<<<< و ======= را داخل کد پاک نکنید، برنامه خطای نحوی می‌گیرد و کامپایل نمی‌شود.',
    },
    interactiveExercises: [
      {
        kind: 'predict_output',
        id: 'ex_git2_easy_predict',
        difficulty: 'easy',
        conceptId: 'concept_git_branch_merge',
        conceptTitleFa: 'کاربرد پرچم -m در commit',
        promptFa: 'گام ۱ (آسان): دستور git commit -m "Add header" چه کاری انجام می‌دهد؟',
        hintFa: 'پرچم -m کوتاه‌شده کلمه Message برای توضیح کوتاه تغییر است.',
        codeLanguage: 'bash',
        code: 'git commit -m "Add header"',
        options: [
          {
            label: 'شاخه‌ای به نام Add header می‌سازد',
            misconceptionFa: 'ساخت شاخه با git branch یا checkout -b انجام می‌شود.',
          },
          { label: 'فایل‌های Stage شده را با پیام "Add header" در تاریخچه محلی ثبت می‌کند' },
          {
            label: 'فایل‌ها را مستقیم روی گیت‌هاب منتشر می‌کند',
            misconceptionFa: 'commit فقط در مخزن محلی (Local) ثبت می‌شود؛ برای ارسال به سرور git push لازم است.',
          },
        ],
        correctIndex: 1,
        successExplanationFa: 'دقیقاً! commit در تاریخچه محلی ثبت می‌شود و با پیام توضیحی همراه است.',
        repairQuestionFa: 'پرچم -m در دستور git commit مخفف چیست؟',
        repairOptionsFa: ['Merge', 'Move', 'Message'],
        repairCorrectIndex: 2,
        simplerExampleCode: 'git commit -m "Initial commit"',
      },
      {
        kind: 'fill_blank',
        id: 'ex_git2_med_fill',
        difficulty: 'medium',
        conceptId: 'concept_git_branch_merge',
        conceptTitleFa: 'ادغام شاخه ویژگی در شاخه اصلی',
        promptFa: 'گام ۲ (متوسط): پس از بازگشت به شاخه main، می‌خواهیم کدهای شاخه feat/quiz را وارد main کنیم. دستور کامل کنید:',
        hintFa: 'دستوری برای ادغام تغییرات یک شاخه دیگر درون شاخه فعلی.',
        codeLanguage: 'bash',
        beforeBlank: 'git checkout main\ngit ',
        afterBlank: ' feat/quiz',
        tokens: ['merge', 'init', 'status', 'clone'],
        correctToken: 'merge',
        tokenMisconceptions: {
          init: 'init برای ساخت مخزن جدید است نه ادغام شاخه‌ها.',
          status: 'status فقط وضعیت را نشان می‌دهد و آرگومان شاخه را ادغام نمی‌کند.',
          clone: 'clone برای دریافت مخزن از ریموت است.',
        },
        successExplanationFa: 'آفرین! git merge feat/quiz تمام کامیت‌های آن شاخه را در main ادغام می‌کند.',
        repairQuestionFa: 'پس از حل یک Merge Conflict در فایل، چه کاری باید انجام دهیم؟',
        repairOptionsFa: [
          'پاک کردن نشانگرهای تداخل، git add و سپس git commit',
          'اجرای دوباره git init',
          'رها کردن نشانگرهای <<<<<<< درون فایل کد',
        ],
        repairCorrectIndex: 0,
        simplerExampleCode: 'git checkout main\ngit merge feat/ui',
      },
      {
        kind: 'order_lines',
        id: 'ex_git2_hard_order',
        difficulty: 'hard',
        conceptId: 'concept_git_branch_merge',
        conceptTitleFa: 'ترتیب کامل چرخه کاری Git',
        promptFa: 'گام ۳ (چالشی): دستورات زیر را به ترتیب معتبر از بررسی وضعیت/آماده‌سازی تا ثبت و ارسال به سرور مرتب کنید:',
        hintFa: 'بررسی وضعیت پیش یا بلافاصله بعد از Stage معتبر است، اما حتماً پیش از commit باید Stage و پیش از push باید commit شده باشد.',
        codeLanguage: 'bash',
        correctOrder: [
          'git status',
          'git add .',
          'git commit -m "Finish lesson"',
          'git push origin main',
        ],
        acceptableOrders: [
          [
            'git status',
            'git add .',
            'git commit -m "Finish lesson"',
            'git push origin main',
          ],
          [
            'git add .',
            'git status',
            'git commit -m "Finish lesson"',
            'git push origin main',
          ],
        ],
        orderMisconceptionFa:
          'برای ثبت و ارسال صحیح، ابتدا فایل‌ها باید با git add . وارد Stage شوند، سپس با git commit ثبت شوند و در نهایت با git push به سرور بروند (اجرای git status پیش یا پس از add هر دو مجاز است).',
        initialScrambled: [
          'git commit -m "Finish lesson"',
          'git push origin main',
          'git status',
          'git add .',
        ],
        successExplanationFa:
          'فوق‌العاده! بندر Git را هم کامل کردید و تمام چرخه واقعی توسعه نرم‌افزار را یاد گرفتید.',
        repairQuestionFa: 'کدام دستور باید حتماً قبل از git commit برای فایل‌های جدید اجرا شود؟',
        repairOptionsFa: ['git push', 'git add', 'git clone'],
        repairCorrectIndex: 1,
        simplerExampleCode: 'git add .\ngit commit -m "Save"',
      },
    ],
    questions: [
      {
        id: 'git_2_q1',
        questionFa: 'ترتیب استاندارد ارسال تغییرات جدید به مخزن ریموت چیست؟',
        optionsFa: [
          'git push → git commit → git add',
          'git add → git commit → git push',
          'git commit → git add → git status',
          'git clone → git init → git push',
        ],
        correctIndex: 1,
        explanationFa: 'ابتدا فایل‌ها را Stage، سپس Commit و در آخر به سرور Push می‌کنیم.',
        hintFa: 'آماده‌سازی ← ثبت ← ارسال.',
      },
      {
        id: 'git_2_q2',
        questionFa: 'چرا از Branch (شاخه) در پروژه‌ها استفاده می‌کنیم؟',
        optionsFa: [
          'برای حذف خودکار فایل‌های قدیمی',
          'برای افزایش سرعت اتصال اینترنت',
          'برای توسعه ویژگی جدید بدون خراب کردن کد پایدار شاخه اصلی (main)',
          'فقط برای تغییر رنگ ترمینال',
        ],
        correctIndex: 2,
        explanationFa: 'شاخه‌ها محیط ایزوله و امنی برای کار هم‌زمان و آزمایش قابلیت‌ها فراهم می‌کنند.',
        hintFa: 'جداسازی ویژگی جدید از کد پایدار.',
      },
      {
        id: 'git_2_q3',
        questionFa: 'Merge Conflict در Git چه زمانی رخ می‌دهد؟',
        optionsFa: [
          'وقتی اینترنت قطع می‌شود',
          'وقتی دو شاخه یا دو نفر هم‌زمان یک بخش مشترک از یک فایل را متفاوت تغییر داده باشند',
          'وقتی نام فایل کوتاه باشد',
          'وقتی دستور git status اجرا شود',
        ],
        correctIndex: 1,
        explanationFa: 'در صورت تداخل هم‌زمان روی یک خط مشترک، Git از شما می‌خواهد نسخه نهایی درست را انتخاب کنید.',
        hintFa: 'تغییر هم‌زمان یک بخش مشترک در دو شاخه.',
      },
      {
        id: 'git_2_q4',
        questionFa: 'چرا پس از بازکردن یک Pull Request یا هنگام git merge باید خط‌های <<<<<<< و ======= را پاک کنیم؟',
        optionsFa: [
          'چون علامت‌های موقت Git هستند و باقی ماندنشان باعث خطای نحوی در کد می‌شود',
          'چون باعث کندی اینترنت می‌شوند',
          'چون فقط در سیستم‌عامل لینوکس مجازند',
          'چون رنگ دکمه‌ها را عوض می‌کنند',
        ],
        correctIndex: 0,
        explanationFa: 'این نشانگرها فقط مرز دو نسخه متضاد را نشان می‌دهند و پس از انتخاب کد درست باید کاملاً حذف شوند.',
        hintFa: 'علامت‌گذاری موقت بخش متضاد.',
      },
      {
        id: 'git_2_q5',
        questionFa: 'اگر دستور git checkout -b feat/quiz را بزنید چه می‌شود؟',
        optionsFa: [
          'شاخه feat/quiz را حذف می‌کند',
          'پروژه را کامپایل می‌کند',
          'به اینترنت متصل می‌شود',
          'یک شاخه جدید به نام feat/quiz می‌سازد و وارد آن می‌شود',
        ],
        correctIndex: 3,
        explanationFa: 'پرچم -b در checkout شاخه جدید را ساخته و هم‌زمان به آن سوییچ می‌کند.',
        hintFa: 'حرف b اول Branch.',
      },
    ],
  },
];
