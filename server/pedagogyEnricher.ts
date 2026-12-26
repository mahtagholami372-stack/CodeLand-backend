import type {
  CodeLineAnnotation,
  InteractiveExercise,
  InteractiveSandboxExercise,
  LevelRecord,
  MentalModelKey,
  VisualDiagramData,
} from '../src/shared/codelandTypes.ts';

const REGION_MENTAL_MODEL: Record<string, MentalModelKey> = {
  html_island: 'html_dom',
  css_plains: 'css_box_flex',
  js_mountains: 'js_array_scope',
  react_forest: 'react_tree_state',
  kotlin_valley: 'kotlin_null_compose',
  git_harbor: 'git_pipeline',
};

const REGION_VISUAL_DIAGRAMS: Record<MentalModelKey, VisualDiagramData> = {
  html_dom: {
    type: 'html_dom',
    titleFa: 'مدل ذهنی درخت DOM در HTML5',
    summaryFa: 'مرورگر هر سند HTML را به شکل یک درخت والد-فرزند می‌خواند تا تگ‌های معنایی و فرم‌ها دسترس‌پذیر شوند.',
    nodes: [
      { id: 'doc', labelFa: 'سند ریشه (html)', detailFa: 'تعیین زبان و جهت راست‌به‌چپ (dir="rtl")', codeSample: '<html lang="fa" dir="rtl">' },
      { id: 'head', labelFa: 'تنظیمات (head)', detailFa: 'UTF-8 و viewport برای نمایش درست در موبایل', codeSample: '<meta name="viewport" ...>' },
      { id: 'main', labelFa: 'بدنه معنایی (main)', detailFa: 'تیتر اصلی h1، فرم متصل با label[for] و دکمه ارسال', codeSample: '<main><label for="msg">...</label></main>' },
    ],
  },
  css_box_flex: {
    type: 'css_box_flex',
    titleFa: 'مدل جعبه‌ای (Box Model) و محور Flexbox',
    summaryFa: 'هر المان از ۴ لایه Content → Padding → Border → Margin تشکیل شده و Flexbox چینش را روی محور اصلی کنترل می‌کند.',
    nodes: [
      { id: 'content', labelFa: 'محتوا (Content)', detailFa: 'عرض و ارتفاع واقعی متن یا تصویر', codeSample: 'box-sizing: border-box;' },
      { id: 'padding', labelFa: 'فاصله داخلی (Padding)', detailFa: 'تنفس بین محتوا و کادر دور آن', codeSample: 'padding: 16px;' },
      { id: 'border', labelFa: 'حاشیه (Border)', detailFa: 'خط دور کارت با گوشه‌های گرد', codeSample: 'border: 1px solid #e2e8f0;' },
      { id: 'flex', labelFa: 'محور Flexbox', detailFa: 'تراز افقی/عمودی فرزندان با gap و align-items', codeSample: 'display: flex; gap: 12px;' },
    ],
  },
  js_array_scope: {
    type: 'js_array_scope',
    titleFa: 'دامنه متغیرها و خط لوله تغییرناپذیر آرایه',
    summaryFa: 'توابع map و filter بدون تغییر دادن آرایه اصلی، داده‌های تمیز و قابل پیش‌بینی برای UI تولید می‌کنند.',
    nodes: [
      { id: 'scope', labelFa: 'متغیر امن (const/let)', detailFa: 'محدود به بلوک {} و ایمن در برابر بازنویسی ناخواسته', codeSample: 'const xp = 40;' },
      { id: 'filter', labelFa: 'گام ۱: پالایش (filter)', detailFa: 'حذف آیتم‌های نامرتبط بدون تغییر آرایه ورودی', codeSample: '.filter((t) => !t.done)' },
      { id: 'map', labelFa: 'گام ۲: تبدیل (map)', detailFa: 'ساخت آرایه جدید از رشته‌ها یا کارت‌های نمایشی', codeSample: '.map((t) => t.title)' },
    ],
  },
  react_tree_state: {
    type: 'react_tree_state',
    titleFa: 'جریان داده یک‌طرفه: State → Props → Re-render',
    summaryFa: 'در React داده‌ها از والد با Props به پایین می‌آیند و تغییر State با setter باعث بازرندر هوشمند کامپوننت می‌شود.',
    nodes: [
      { id: 'state', labelFa: 'حافظه محلی (useState)', detailFa: 'نگهداری مقدار زنده با آپدیت تابعی', codeSample: 'setCount((prev) => prev + 1)' },
      { id: 'props', labelFa: 'ورودی خواندنی (Props)', detailFa: 'ارسال داده به کامپوننت فرزند با key یکتا', codeSample: '<Card key={item.id} xp={count} />' },
      { id: 'render', labelFa: 'بازرندر (Re-render)', detailFa: 'به‌روزرسانی خودکار DOM مجازی با تغییر State', codeSample: 'return <h3>{count}</h3>' },
    ],
  },
  kotlin_null_compose: {
    type: 'kotlin_null_compose',
    titleFa: 'ایمنی Null در Kotlin و درخت Jetpack Compose',
    summaryFa: 'عملگرهای ?. و ?: جلوی کرش NullPointerException را می‌گیرند و Modifier ظاهر چیدمان Compose را می‌سازد.',
    nodes: [
      { id: 'val', labelFa: 'ایمنی نوع (val & String?)', detailFa: 'تفکیک واضح متغیرهای ثابت و مقادیر Nullable', codeSample: 'val name: String? = null' },
      { id: 'elvis', labelFa: 'نجات با الویس (?:)', detailFa: 'برگرداندن مقدار پیش‌فرض هنگام null بودن ورودی', codeSample: 'val safe = baseXp ?: 0' },
      { id: 'compose', labelFa: 'چیدمان @Composable', detailFa: 'ترکیب Column/Row با Modifier.padding', codeSample: 'Column(Modifier.padding(16.dp))' },
    ],
  },
  git_pipeline: {
    type: 'git_pipeline',
    titleFa: 'مسیر زندگی تغییرات در Git',
    summaryFa: 'هر تغییر پیش از ارسال به ریموت از چهار ایستگاه Working → Staging → Local Commit → Remote Push عبور می‌کند.',
    nodes: [
      { id: 'working', labelFa: '۱. فضای کاری (Working)', detailFa: 'ویرایش فایل‌ها و بررسی تفاوت با git diff', codeSample: 'git status && git diff' },
      { id: 'staging', labelFa: '۲. سبد آماده (Staging)', detailFa: 'انتخاب فایل‌های آماده ثبت یا حل‌شده پس از Conflict', codeSample: 'git add Theme.kt' },
      { id: 'commit', labelFa: '۳. کامیت محلی (Commit)', detailFa: 'ثبت نقطه بازگشت دائمی با پیام استاندارد', codeSample: 'git commit -m "feat: add card"' },
      { id: 'remote', labelFa: '۴. مخزن ریموت (Push/Merge)', detailFa: 'همگام‌سازی و ادغام تمیز شاخه‌ها با تیم', codeSample: 'git push origin main' },
    ],
  },
};

function buildThreeTierHints(ex: InteractiveExercise): [string, string, string] {
  if (ex.hintsFa && ex.hintsFa.length === 3) {
    return ex.hintsFa;
  }

  const nudge = `گام ۱ (سرنخ مفهومی): موضوع این تمرین «${ex.conceptTitleFa}» است. ${ex.hintFa}`;

  if (ex.kind === 'predict_output') {
    const lineCount = ex.code.split('\n').length;
    return [
      nudge,
      `گام ۲ (نقطه تمرکز): کد ${lineCount} خطی را از بالا به پایین دنبال کنید و مقدار متغیرها یا خروجی تگ پایانی را یادداشت کنید.`,
      `گام ۳ (الگوی راهنما): پیش از انتخاب گزینه، بررسی کنید آخرین دستور یا تگ رندرشده دقیقاً چه متنی یا مقداری تولید می‌کند (${ex.options.length} گزینه).`,
    ];
  }

  if (ex.kind === 'find_bug') {
    const targetLine = ex.bugLineIndex + 1;
    const sampleLine = ex.lines[ex.bugLineIndex]?.trim() ?? '';
    const firstToken = sampleLine.split(/\s+/)[0] ?? '';
    return [
      nudge,
      `گام ۲ (نقطه تمرکز): خط شماره ${targetLine} کد را با دقت بیشتری از نظر نام ویژگی، علامت یا کلیدواژه بررسی کنید.`,
      `گام ۳ (الگوی راهنما): در حوالی «${firstToken || `خط ${targetLine}`}» باید ساختار صحیح مطابق استاندارد ${ex.codeLanguage.toUpperCase()} اصلاح شود.`,
    ];
  }

  if (ex.kind === 'fill_blank') {
    const blankLen = ex.correctToken.length;
    const firstChar = ex.correctToken[0] ?? '';
    return [
      nudge,
      `گام ۲ (نقطه تمرکز): به کلمه یا علامت درست پیش و پس از جای خالی دقت کنید (به دنبال سینتکس ${ex.codeLanguage.toUpperCase()}).`,
      `گام ۳ (الگوی راهنما): عبارت مورد نیاز ${blankLen} کاراکتر دارد و با «${firstChar}» شروع می‌شود؛ می‌توانید مستقیم تایپش کنید یا از گزینه‌ها بردارید.`,
    ];
  }

  if (ex.kind === 'sandbox') {
    const requiredTokens = ex.assertions.slice(0, 2).join(' ، ');
    return [
      nudge,
      `گام ۲ (نقطه تمرکز): مطمئن شوید کد شما در سندباکس شامل ساختارهای کلیدی (${requiredTokens}) است.`,
      `گام ۳ (الگوی راهنما): خروجی مورد انتظار برابر با «${ex.expectedOutput}» است؛ کد اولیه را بر همین اساس تکمیل و اجرا کنید.`,
    ];
  }

  // order_lines
  const firstExpected = ex.correctOrder[0]?.trim() ?? '';
  const lastExpected = ex.correctOrder[ex.correctOrder.length - 1]?.trim() ?? '';
  return [
    nudge,
    `گام ۲ (نقطه تمرکز): اول مشخص کنید کدام دستور یا تگ باید آغازگر بلوک باشد (خط اول).`,
    `گام ۳ (الگوی راهنما): ساختار با «${firstExpected.slice(0, 22)}» شروع می‌شود و در پایان با «${lastExpected.slice(0, 22)}» بسته می‌شود.`,
  ];
}

function buildLineAnnotations(level: LevelRecord): CodeLineAnnotation[] {
  if (level.lesson.codeAnnotationsFa && level.lesson.codeAnnotationsFa.length > 0) {
    return level.lesson.codeAnnotationsFa;
  }

  const lines = level.lesson.codeSnippet.split('\n');
  const annotations: CodeLineAnnotation[] = [];
  const lang = level.lesson.codeLanguage;

  lines.forEach((raw, idx) => {
    const line = raw.trim();
    const lineNum = idx + 1;
    if (!line || line.startsWith('//') || line.startsWith('/*')) return;

    if (lang === 'html') {
      if (line.includes('<!DOCTYPE')) {
        annotations.push({ line: lineNum, noteFa: 'اعلان HTML5 برای اجرای استاندارد مرورگر.' });
      } else if (line.includes('<meta') && line.includes('viewport')) {
        annotations.push({ line: lineNum, noteFa: 'عرض صفحه را با صفحه موبایل هماهنگ می‌کند.' });
      } else if (line.includes('<label')) {
        annotations.push({ line: lineNum, noteFa: 'برچسب کلیک‌پذیر متصل به فیلد ورودی با ویژگی for.' });
      } else if (line.includes('<input')) {
        annotations.push({ line: lineNum, noteFa: 'فیلد ورودی با شناسه id و کلید ارسال name.' });
      } else if (line.includes('<form')) {
        annotations.push({ line: lineNum, noteFa: 'ظرف فرم برای گردآوری و ارسال داده‌های کاربر.' });
      } else if (line.includes('<h1') || line.includes('<header') || line.includes('<footer')) {
        annotations.push({ line: lineNum, noteFa: 'تگ معنایی برای ساختار روشن سند و سئو.' });
      }
    } else if (lang === 'css') {
      if (line.includes('display: flex') || line.includes('display: grid')) {
        annotations.push({ line: lineNum, noteFa: 'فعال‌سازی چیدمان مدرن Flexbox یا CSS Grid.' });
      } else if (line.includes('grid-template-columns')) {
        annotations.push({ line: lineNum, noteFa: 'تعریف ستون‌های خودکار واکنش‌گرا در عرض‌های مختلف.' });
      } else if (line.includes('padding') || line.includes('margin') || line.includes('gap')) {
        annotations.push({ line: lineNum, noteFa: 'تنظیم فضای داخلی، بیرونی یا فاصله میان آیتم‌ها.' });
      } else if (line.startsWith('@media')) {
        annotations.push({ line: lineNum, noteFa: 'شرط واکنش‌گرا بر اساس عرض صفحه‌نمایش کاربر.' });
      }
    } else if (lang === 'javascript') {
      if (line.startsWith('const ') || line.startsWith('let ')) {
        annotations.push({ line: lineNum, noteFa: 'تعریف متغیر امن (const برای ثابت، let برای قابل تغییر).' });
      } else if (line.includes('.filter(') || line.includes('.map(')) {
        annotations.push({ line: lineNum, noteFa: 'تبدیل یا فیلتر آرایه بدون تغییر داده اصلی.' });
      } else if (line.includes('return ')) {
        annotations.push({ line: lineNum, noteFa: 'برگرداندن نتیجه نهایی از بدنه تابع.' });
      } else if (line.includes('console.log')) {
        annotations.push({ line: lineNum, noteFa: 'چاپ مقدار در کنسول برای بررسی اجرای کد.' });
      }
    } else if (lang === 'jsx') {
      if (line.startsWith('import ')) {
        annotations.push({ line: lineNum, noteFa: 'وارد کردن کامپوننت یا Hook مورد نیاز React.' });
      } else if (line.includes('useState(')) {
        annotations.push({ line: lineNum, noteFa: 'تعریف وضعیت واکنش‌گرا که با تغییرش UI دوباره رندر می‌شود.' });
      } else if (line.includes('useEffect(')) {
        annotations.push({ line: lineNum, noteFa: 'اجرای اثر جانبی (مثل fetch) طبق آرایه وابستگی.' });
      } else if (line.includes('className=')) {
        annotations.push({ line: lineNum, noteFa: 'نام کلاس استایل در JSX (به جای class در HTML).' });
      }
    } else if (lang === 'kotlin') {
      if (line.includes('@Composable')) {
        annotations.push({ line: lineNum, noteFa: 'معرفی تابع رابط کاربری به کامپایلر Jetpack Compose.' });
      } else if (line.includes('remember')) {
        annotations.push({ line: lineNum, noteFa: 'حفظ مقدار وضعیت بین بازرندرهای صفحه (Recomposition).' });
      } else if (line.includes('val ') || line.includes('var ')) {
        annotations.push({ line: lineNum, noteFa: 'val برای مقدار ثابت و var برای مقدار قابل‌تغییر.' });
      } else if (line.includes('?.') || line.includes('?:')) {
        annotations.push({ line: lineNum, noteFa: 'مدیریت امن مقدار null با Safe Call و اپراتور الویس.' });
      } else if (line.includes('Column(') || line.includes('Row(') || line.includes('LazyColumn')) {
        annotations.push({ line: lineNum, noteFa: 'ظرف چیدمان Compose با پشتیبانی از Modifier.' });
      }
    } else if (lang === 'bash') {
      if (line.startsWith('git add')) {
        annotations.push({ line: lineNum, noteFa: 'انتقال تغییرات به Staging Area پیش از Commit.' });
      } else if (line.startsWith('git commit')) {
        annotations.push({ line: lineNum, noteFa: 'ثبت یک نقطه بازگشت دائمی با پیام توضیحی.' });
      } else if (line.startsWith('git push') || line.startsWith('git pull')) {
        annotations.push({ line: lineNum, noteFa: 'همگام‌سازی مخزن محلی با سرور ریموت.' });
      } else if (line.startsWith('git merge') || line.startsWith('git checkout') || line.startsWith('git switch')) {
        annotations.push({ line: lineNum, noteFa: 'جابه‌جایی بین شاخه‌ها یا ادغام تغییرات آن‌ها.' });
      }
    }
  });

  if (annotations.length === 0 && lines.length > 0) {
    annotations.push({
      line: 1,
      noteFa: level.lesson.keyTakeawayFa,
    });
  }
  return annotations.slice(0, 4);
}

function buildDefaultSimulatedOutput(level: LevelRecord): string[] {
  if (level.lesson.simulatedOutput && level.lesson.simulatedOutput.length > 0) {
    return level.lesson.simulatedOutput;
  }
  switch (level.regionId) {
    case 'kotlin_valley':
      return [
        '[Kotlin Compiler] Build succeeded (0 errors)',
        `> Running ${level.titleEn}...`,
        'Output: مقدار محاسبه و وضعیت Compose با موفقیت رندر شد ✓',
      ];
    case 'js_mountains':
      return [
        `> node ${level.id}.js`,
        '[Console] متغیرها و آرایه‌ها ارزیابی شدند',
        'Result: خروجی بدون خطا در کنسول چاپ شد ✓',
      ];
    case 'git_harbor':
      return [
        '$ git status',
        'On branch main — working tree clean',
        '✓ تاریخچه مخزن و همگام‌سازی با ریموت تایید شد.',
      ];
    case 'react_forest':
      return [
        '[React 19] Component mounted cleanly',
        'Props -> State -> Re-render cycle verified ✓',
      ];
    default:
      return [
        `[${level.lesson.codeLanguage.toUpperCase()}] Parsed cleanly`,
        'خروجی ساختار و استایل در پیش‌نمایش آماده است ✓',
      ];
  }
}

interface CapstoneSpec {
  capstoneTitleFa: string;
  capstoneBriefFa: string;
  capstoneStarterCode: string;
  capstoneChecklistFa: string[];
  simulatedOutput: string[];
  bossExercise: InteractiveExercise;
  sandboxExercise: InteractiveSandboxExercise;
}

const CAPSTONE_SPECS: Record<string, CapstoneSpec> = {
  kotlin_lvl_3: {
    capstoneTitleFa: 'پروژه باس دره کاتلین: ماشین‌حساب انعام و XP با Null Safety',
    capstoneBriefFa:
      'در این پروژه پایانی، تابعی در Kotlin می‌سازید که امتیاز پایه و انعام اختیاری (Nullable) را بگیرد، با اپراتور الویس ?: مقدار پیش‌فرض بدهد و نتیجه را روی کارت Compose نمایش دهد.',
    capstoneStarterCode: `@Composable
fun TipXpCalculatorCard(baseXp: Int?, bonus: Int = 10) {
  val safeXp = baseXp ?: 0
  val total = safeXp + bonus
  Column(modifier = Modifier.padding(16.dp)) {
    Text("مجموع امتیاز: $total XP")
  }
}`,
    capstoneChecklistFa: [
      'دریافت ورودی Nullable با Int? و جلوگیری از کرش',
      'جایگزینی null با مقدار امن پیش‌فرض به کمک ?:',
      'نمایش نتیجه زنده داخل Column با Modifier.padding',
    ],
    simulatedOutput: [
      'TipXpCalculatorCard(baseXp = null, bonus = 15)',
      'safeXp = 0 (Elvis fallback applied)',
      'UI Rendered: "مجموع امتیاز: 15 XP" ✓',
    ],
    bossExercise: {
      kind: 'fill_blank',
      exerciseType: 'fill_blank',
      id: 'ex_kt3_capstone_boss',
      difficulty: 'hard',
      conceptId: 'concept_kotlin_compose',
      conceptTitleFa: 'پروژه باس: ترکیب Null Safety و Compose',
      promptFa:
        'چالش باس: در ماشین‌حساب امتیاز زیر اگر baseXp برابر null بود باید ۰ در نظر گرفته شود تا برنامه کرش نکند. جای خالی را تایپ یا انتخاب کنید:',
      hintFa: 'اپراتور جایگزین مقدار null در کاتلین دو کاراکتر علامت سؤال و دونقطه است.',
      hintsFa: [
        'گام ۱ (سرنخ مفهومی): برای مقدار پیش‌فرضِ مقادیر Nullable در کاتلین از اپراتور الویس استفاده می‌کنیم.',
        'گام ۲ (نقطه تمرکز): بین baseXp (از نوع Int?) و عدد 0 قرار می‌گیرد.',
        'گام ۳ (الگوی راهنما): الگوی دقیق در کاتلین: `val safeXp = baseXp ?: 0` است.',
      ],
      codeLanguage: 'kotlin',
      beforeBlank: 'fun calculateTotalXp(baseXp: Int?, bonus: Int = 10): Int {\n  val safeXp = baseXp ',
      afterBlank: ' 0\n  return safeXp + bonus\n}',
      tokens: ['?:', '?.', '!!', '=='],
      correctToken: '?:',
      acceptableTokens: ['?:'],
      allowTypedInput: true,
      tokenMisconceptions: {
        '?.': 'عملگر ?. فقط دسترسی ایمن می‌دهد اما هنگام null شدن به تنهایی مقدار ۰ برنمی‌گرداند.',
        '!!': 'عملگر !! در صورت null بودن باعث کرش فوری NullPointerException می‌شود!',
        '==': 'عملگر == مقایسه منطقی (Boolean) برمی‌گرداند، نه مقدار عددی جایگزین.',
      },
      successExplanationFa: 'آفرین باس دره کاتلین! تابع ماشین‌حساب XP شما هم Null-Safe و هم آماده استفاده در Jetpack Compose است.',
      repairQuestionFa: 'اگر ورودی baseXp برابر null باشد، خروجی `baseXp ?: 0` چیست؟',
      repairOptionsFa: ['0', 'null', 'خطای زمان اجرا'],
      repairCorrectIndex: 0,
      simplerExampleCode: 'val xp: Int? = null\nval safe = xp ?: 0 // 0',
    },
    sandboxExercise: {
      kind: 'sandbox',
      exerciseType: 'sandbox',
      id: 'ex_kt3_capstone_sandbox',
      difficulty: 'hard',
      conceptId: 'concept_kotlin_compose',
      conceptTitleFa: 'سندباکس باس: تابع ماشین‌حساب XP با اپراتور الویس',
      promptFa:
        'کد سندباکس Kotlin زیر را تکمیل کنید تا اگر baseXp مقدار null داشت، با ?: صفر شود و مجموع آن با bonus برگردد:',
      hintFa: 'مقدار safeXp را با استفاده از `baseXp ?: 0` محاسبه و با bonus جمع بزنید.',
      hintsFa: [
        'گام ۱ (سرنخ مفهومی): ورودی baseXp از نوع Int? ممکن است null باشد.',
        'گام ۲ (نقطه تمرکز): خط `val safeXp = ...` را با اپراتور الویس کامل کنید.',
        'گام ۳ (الگوی راهنما): `val safeXp = baseXp ?: 0` و `return safeXp + bonus` را بنویسید.',
      ],
      codeLanguage: 'kotlin',
      previewMode: 'kotlin',
      starterCode: `fun calcXp(baseXp: Int?, bonus: Int = 15): Int {\n  val safeXp = /* اینجا بنویسید */\n  return safeXp + bonus\n}`,
      solutionCode: `fun calcXp(baseXp: Int?, bonus: Int = 15): Int {\n  val safeXp = baseXp ?: 0\n  return safeXp + bonus\n}`,
      expectedOutput: '15',
      assertions: ['baseXp ?: 0', 'return safeXp + bonus'],
      misconceptionFa: 'برای جلوگیری از کرش در ورودی Int? باید با اپراتور ?: مقدار جایگزین 0 بدهید.',
      successExplanationFa: 'سندباکس کاتلین با موفقیت پاس شد! خروجی calcXp(null, 15) برابر 15 خواهد بود.',
      repairQuestionFa: 'کدام خط زیر مقدار null را به ۰ تبدیل می‌کند؟',
      repairOptionsFa: ['val safeXp = baseXp ?: 0', 'val safeXp = baseXp!!', 'val safeXp = baseXp?.0'],
      repairCorrectIndex: 0,
      simplerExampleCode: 'val safe = nullableXp ?: 0',
    },
  },
  html_lvl_5: {
    capstoneTitleFa: 'پروژه باس جزیره HTML: صفحه بیوگرافی شخصی معنایی و دسترس‌پذیر',
    capstoneBriefFa:
      'تمام آموخته‌های جزیره HTML را ترکیب کنید: اسکلت استاندارد معنایی (<header>، <main>، <footer>) به همراه فرم ارتباطی دسترس‌پذیر با اتصال دقیق label و input.',
    capstoneStarterCode: `<main dir="rtl">
  <article>
    <h1>سارا محمدی — توسعه‌دهنده وب</h1>
    <p>علاقه‌مند به طراحی صفحات سریع و دسترس‌پذیر.</p>
  </article>
  <form>
    <label for="contact-msg">پیام شما:</label>
    <textarea id="contact-msg" name="message" required></textarea>
    <button type="submit">ارسال پیام</button>
  </form>
</main>`,
    capstoneChecklistFa: [
      'استفاده از تگ‌های معنایی <main>، <article> و <footer>',
      'تکمیل فرم تماس با <label for="..."> و name یکتا',
      'رعایت جهت راست‌به‌چپ (dir="rtl") و متن جایگزین تصویر',
    ],
    simulatedOutput: [
      '[HTML5 Validator] Document tree valid (0 accessibility errors)',
      'Landmarks detected: <main>, <article>, <form>',
      'Label-to-input association: "contact-msg" ✓',
    ],
    bossExercise: {
      kind: 'fill_blank',
      exerciseType: 'fill_blank',
      id: 'ex_html5_capstone_boss',
      difficulty: 'hard',
      conceptId: 'concept_html_forms',
      conceptTitleFa: 'پروژه باس: فرم بیوگرافی دسترس‌پذیر',
      promptFa:
        'چالش باس: در صفحه بیوگرافی شخصی، برچسب پیام را دقیقاً به فیلد <textarea id="bio-msg"> متصل کنید:',
      hintFa: 'ویژگی اتصال در تگ <label> باید دقیقاً هم‌نام با id فیلد مقابلش باشد.',
      hintsFa: [
        'گام ۱ (سرنخ مفهومی): برای دسترس‌پذیری فرم، <label> با یک ویژگی خاص به id فیلد اشاره می‌کند.',
        'گام ۲ (نقطه تمرکز): داخل تگ باز <label ___="bio-msg"> دقیقاً نام ویژگی اتصال را بنویسید.',
        'گام ۳ (الگوی راهنما): نام این ویژگی سه‌حرفی انگلیسی «for» است.',
      ],
      codeLanguage: 'html',
      beforeBlank: '<label ',
      afterBlank: '="bio-msg">پیام به من:</label>\n<textarea id="bio-msg" name="message"></textarea>',
      tokens: ['for', 'id', 'name', 'href'],
      correctToken: 'for',
      acceptableTokens: ['for'],
      allowTypedInput: true,
      tokenMisconceptions: {
        id: 'id متعلق به فیلد ورودی است تا منحصربه‌فرد شناسایی شود، نه ویژگی اتصال در label.',
        name: 'name نام کلید داده هنگام ارسال به سرور است.',
        href: 'href مخصوص لینک‌ها در تگ <a> است.',
      },
      successExplanationFa: 'عالی! صفحه بیوگرافی و فرم ارتباطی شما کاملاً استاندارد و دسترس‌پذیر ساخته شد.',
      repairQuestionFa: 'کدام ویژگی داخل <label> آن را به <textarea id="msg"> وصل می‌کند؟',
      repairOptionsFa: ['for="msg"', 'name="msg"', 'target="msg"'],
      repairCorrectIndex: 0,
      simplerExampleCode: '<label for="msg">پیام</label>\n<textarea id="msg"></textarea>',
    },
    sandboxExercise: {
      kind: 'sandbox',
      exerciseType: 'sandbox',
      id: 'ex_html5_capstone_sandbox',
      difficulty: 'hard',
      conceptId: 'concept_html_forms',
      conceptTitleFa: 'سندباکس باس: ساخت فرم ارتباطی دسترس‌پذیر در HTML',
      promptFa:
        'سندباکس HTML زیر را طوری ویرایش کنید که یک برچسب با ویژگی `for="email"` و یک فیلد ورودی با `id="email"` و `name="email"` داشته باشد:',
      hintFa: 'تگ `<label for="email">` و `<input id="email" name="email" type="email" />` را داخل فرم بنویسید.',
      hintsFa: [
        'گام ۱ (سرنخ مفهومی): اتصال بین برچسب و ورودی نیازمند برابری `for` و `id` است.',
        'گام ۲ (نقطه تمرکز): به تگ `<input>` ویژگی `name="email"` هم بدهید تا داده ارسال شود.',
        'گام ۳ (الگوی راهنما): `<label for="email">ایمیل</label><input id="email" name="email" type="email" />`',
      ],
      codeLanguage: 'html',
      previewMode: 'html_css',
      starterCode: `<form>\n  <!-- اینجا label و input ایمیل را بنویسید -->\n</form>`,
      solutionCode: `<form>\n  <label for="email">ایمیل:</label>\n  <input id="email" name="email" type="email" />\n</form>`,
      expectedOutput: '<form><label for="email">',
      assertions: ['for="email"', 'id="email"', 'name="email"'],
      misconceptionFa: 'حتماً هر سه ویژگی for="email"، id="email" و name="email" را در فرم قرار دهید.',
      successExplanationFa: 'آفرین! فرم HTML شما کاملاً دسترس‌پذیر و آماده اتصال به بک‌اند است.',
      repairQuestionFa: 'ویژگی `name` در `<input>` چه نقشی دارد؟',
      repairOptionsFa: ['کلید ارسال مقدار فیلد به سرور است', 'رنگ ورودی را عوض می‌کند', 'تگ را مخفی می‌کند'],
      repairCorrectIndex: 0,
      simplerExampleCode: '<label for="email">ایمیل</label>\n<input id="email" name="email" />',
    },
  },
  css_lvl_3: {
    capstoneTitleFa: 'پروژه باس دشت CSS: کارت پروفایل موبایل واکنش‌گرا با Flexbox',
    capstoneBriefFa:
      'کارت پروفایل کاربری بسازید که در موبایل خوانا بماند: دارای فاصله داخلی متعادل، تراز افقی آواتار و مشخصات با Flexbox و چینش واکنش‌گرا.',
    capstoneStarterCode: `.profile-card {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 16px;
  border-radius: 16px;
  background: #ffffff;
  border: 1px solid #e2e8f0;
}`,
    capstoneChecklistFa: [
      'چیدمان افقی آواتار و اطلاعات با display: flex و gap',
      'تراز عمودی دقیق وسط با align-items: center',
      'حفظ عرض امن موبایل با max-width و border-box',
    ],
    simulatedOutput: [
      '[CSS Layout Engine] Flex row computed in RTL mode',
      'Box model: content + 16px padding + 1px border (border-box)',
      'Mobile viewport 360px: Zero horizontal overflow ✓',
    ],
    bossExercise: {
      kind: 'fill_blank',
      exerciseType: 'fill_blank',
      id: 'ex_css3_capstone_boss',
      difficulty: 'hard',
      conceptId: 'concept_css_responsive_grid',
      conceptTitleFa: 'پروژه باس: تراز کارت پروفایل با Flexbox',
      promptFa:
        'چالش باس: برای اینکه کارت‌های پروفایل در شبکه واکنش‌گرا در موبایل تک‌ستونه و در دسکتاپ چندستونه شوند، تابع تکرار Grid را کامل کنید:',
      hintFa: 'به جای عدد ثابت ستون، کلیدواژه‌ای که تعداد ستون را خودکار تنظیم می‌کند بنویسید.',
      hintsFa: [
        'گام ۱ (سرنخ مفهومی): تابع repeat می‌تواند به جای عدد ثابت، کلیدواژه تطبیقی بگیرد.',
        'گام ۲ (نقطه تمرکز): داخل repeat(___, minmax(240px, 1fr)) نام الگو را بگذارید.',
        'گام ۳ (الگوی راهنما): عبارت استاندارد CSS برای پر کردن خودکار ستون‌ها `auto-fit` است.',
      ],
      codeLanguage: 'css',
      beforeBlank: '.cards {\n  display: grid;\n  grid-template-columns: repeat(',
      afterBlank: ', minmax(240px, 1fr));\n  gap: 16px;\n}',
      tokens: ['auto-fit', '3', 'wrap', 'flex'],
      correctToken: 'auto-fit',
      acceptableTokens: ['auto-fit', 'auto-fill'],
      allowTypedInput: true,
      tokenMisconceptions: {
        '3': 'عدد ۳ ثابت همیشه ۳ ستون می‌سازد و در موبایل خیلی باریک و فشرده می‌شود.',
        wrap: 'wrap مربوط به flex-wrap است نه repeat در CSS Grid.',
        flex: 'flex نامگذاری نامعتبر برای تعداد ستون در repeat است.',
      },
      successExplanationFa: 'فوق‌العاده! کارت پروفایل و شبکه شما در موبایل و دسکتاپ کاملاً واکنش‌گراست.',
      repairQuestionFa: 'چرا `repeat(auto-fit, minmax(240px, 1fr))` از `repeat(3, 1fr)` بهتر است؟',
      repairOptionsFa: [
        'تعداد ستون‌ها را متناسب با عرض صفحه خودکار کم و زیاد می‌کند',
        'فقط در اینترنت اکسپلورر کار می‌کند',
        'رنگ متن‌ها را تغییر می‌دهد',
      ],
      repairCorrectIndex: 0,
      simplerExampleCode: 'grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));',
    },
    sandboxExercise: {
      kind: 'sandbox',
      exerciseType: 'sandbox',
      id: 'ex_css3_capstone_sandbox',
      difficulty: 'hard',
      conceptId: 'concept_css_responsive_grid',
      conceptTitleFa: 'سندباکس باس: استایل کارت پروفایل با Flexbox',
      promptFa:
        'قانون CSS زیر را تکمیل کنید تا `.profile-card` به صورت Flex چیده شود، آیتم‌ها از وسط عمودی تراز شوند و فاصله `gap: 12px` داشته باشد:',
      hintFa: 'سه ویژگی `display: flex;`، `align-items: center;` و `gap: 12px;` را بنویسید.',
      hintsFa: [
        'گام ۱ (سرنخ مفهومی): برای چیدمان افقی کارت باید display را flex کنید.',
        'گام ۲ (نقطه تمرکز): تراز عمودی فرزندان با `align-items: center;` انجام می‌شود.',
        'گام ۳ (الگوی راهنما): `display: flex; align-items: center; gap: 12px;` را درون `.profile-card` قرار دهید.',
      ],
      codeLanguage: 'css',
      previewMode: 'html_css',
      starterCode: `.profile-card {\n  display: flex;\n  /* تراز وسط و فاصله 12px را اضافه کنید */\n}`,
      solutionCode: `.profile-card {\n  display: flex;\n  align-items: center;\n  gap: 12px;\n}`,
      expectedOutput: 'flex-row-center-12px',
      assertions: ['display: flex', 'align-items: center', 'gap: 12px'],
      misconceptionFa: 'مطمئن شوید هر سه دستور `display: flex`، `align-items: center` و `gap: 12px` نوشته شده‌اند.',
      successExplanationFa: 'عالی! کارت پروفایل موبایل شما با Flexbox تمیز و بدون سرریز افقی است.',
      repairQuestionFa: 'کدام ویژگی فاصله بین فرزندان یک کانتینر Flex را تنظیم می‌کند؟',
      repairOptionsFa: ['gap', 'padding-inner', 'margin-flex'],
      repairCorrectIndex: 0,
      simplerExampleCode: '.row { display: flex; gap: 12px; }',
    },
  },
  js_lvl_3: {
    capstoneTitleFa: 'پروژه باس کوه‌های JS: فیلتر و قالب‌بندی لیست زنده چالش‌ها',
    capstoneBriefFa:
      'با زنجیره filter و map آرایه‌ای از چالش‌های کدنویسی را پردازش کنید: فقط چالش‌های فعال را جدا کرده و به عنوان متن آماده نمایش تبدیل نمایید.',
    capstoneStarterCode: `const tasks = [
  { title: 'Flexbox', xp: 40, done: false },
  { title: 'HTML Tags', xp: 20, done: true },
  { title: 'Compose', xp: 80, done: false }
];
const activeLabels = tasks
  .filter((t) => !t.done)
  .map((t) => \`\${t.title} (+\${t.xp} XP)\`);`,
    capstoneChecklistFa: [
      'جداسازی آیتم‌های انجام‌نشده با .filter()',
      'تبدیل هر شیء به رشته قالب‌بندی‌شده با .map() و Template Literal',
      'بدون تغییر مستقیم آرایه اصلی tasks',
    ],
    simulatedOutput: [
      '> tasks.filter((t) => !t.done) -> 2 items',
      '> .map(...) -> ["Flexbox (+40 XP)", "Compose (+80 XP)"]',
      'Original array preserved: tasks.length === 3 ✓',
    ],
    bossExercise: {
      kind: 'fill_blank',
      exerciseType: 'fill_blank',
      id: 'ex_js3_capstone_boss',
      difficulty: 'hard',
      conceptId: 'concept_js_arrays_methods',
      conceptTitleFa: 'پروژه باس: زنجیره filter و map',
      promptFa:
        'چالش باس: پس از فیلتر کردن چالش‌های باز، کدام متد آرایه هر شیء را به یک رشته برچسب جدید تبدیل می‌کند؟',
      hintFa: 'متدی که طول آرایه را تغییر نمی‌دهد و هر عضو را به شکل جدیدی نگاشت می‌کند.',
      hintsFa: [
        'گام ۱ (سرنخ مفهومی): filter تعداد اعضا را کم می‌کند، اما برای تبدیل شکل هر عضو متد دیگری لازم است.',
        'گام ۲ (نقطه تمرکز): بلافاصله بعد از پرانتز filter نقطه و نام متد تبدیل را بگذارید.',
        'گام ۳ (الگوی راهنما): نام این متد سه‌حرفی معروف جاوااسکریپت `map` است.',
      ],
      codeLanguage: 'javascript',
      beforeBlank: 'const labels = tasks\n  .filter((t) => !t.done)\n  .',
      afterBlank: '((t) => `${t.title} (+${t.xp})`);',
      tokens: ['map', 'push', 'find', 'forEach'],
      correctToken: 'map',
      acceptableTokens: ['map'],
      allowTypedInput: true,
      tokenMisconceptions: {
        push: 'push فقط یک عضو به انتهای آرایه قبلی اضافه می‌کند.',
        find: 'find فقط اولین عضو مطابق شرط را برمی‌گرداند و آرایه نمی‌سازد.',
        forEach: 'forEach مقدار بازگشتی ندارد (undefined برمی‌گرداند) و آرایه جدید نمی‌سازد.',
      },
      successExplanationFa: 'عالی! زنجیره filter و map یکی از پرکاربردترین الگوهای جاوااسکریپت و React است.',
      repairQuestionFa: 'خروجی `[1, 2, 3].map((n) => n * 10)` چیست؟',
      repairOptionsFa: ['[10, 20, 30]', '60', 'undefined'],
      repairCorrectIndex: 0,
      simplerExampleCode: '[1, 2].map((x) => `${x} XP`) // ["1 XP", "2 XP"]',
    },
    sandboxExercise: {
      kind: 'sandbox',
      exerciseType: 'sandbox',
      id: 'ex_js3_capstone_sandbox',
      difficulty: 'hard',
      conceptId: 'concept_js_arrays_methods',
      conceptTitleFa: 'سندباکس باس: فیلتر و نگاشت امتیازهای قبولی',
      promptFa:
        'در سندباکس JS زیر امتیازهای ۶۰ به بالا را با `.filter()` جدا کنید و سپس با `.map()` هر عدد را به `${s} XP` تبدیل نمایید:',
      hintFa: 'از زنجیره `.filter((s) => s >= 60).map((s) => `${s} XP`)` استفاده کنید.',
      hintsFa: [
        'گام ۱ (سرنخ مفهومی): ابتدا اعضا را شرط‌بندی (filter) و سپس قالب‌بندی (map) کنید.',
        'گام ۲ (نقطه تمرکز): شرط قبولی `s >= 60` است.',
        'گام ۳ (الگوی راهنما): `scores.filter((s) => s >= 60).map((s) => `${s} XP`)`',
      ],
      codeLanguage: 'javascript',
      previewMode: 'js',
      starterCode: `const scores = [40, 60, 95];\nconst labels = scores\n  /* زنجیره filter و map را بنویسید */;`,
      solutionCode: `const scores = [40, 60, 95];\nconst labels = scores\n  .filter((s) => s >= 60)\n  .map((s) => \`\${s} XP\`);`,
      expectedOutput: '["60 XP", "95 XP"]',
      assertions: ['.filter(', '>= 60', '.map('],
      misconceptionFa: 'هر دو متد `.filter(` با شرط `>= 60` و `.map(` باید روی scores زنجیره شوند.',
      successExplanationFa: 'درست است! زنجیره filter و map آرایه `["60 XP", "95 XP"]` را بدون تغییر scores تولید کرد.',
      repairQuestionFa: 'اگر آرایه ۵ عضو داشته باشد و فقط ۲ عضو شرط filter را رد کنند، آرایه نهایی چند عضو دارد؟',
      repairOptionsFa: ['2 عضو', '5 عضو', '1 عضو'],
      repairCorrectIndex: 0,
      simplerExampleCode: 'scores.filter(s => s >= 60).map(s => `${s} XP`)',
    },
  },
  react_lvl_effects: {
    capstoneTitleFa: 'پروژه باس جنگل React: کارت شمارنده و تسک زنده با useState',
    capstoneBriefFa:
      'یک کامپوننت تعاملی بسازید که لیست تسک‌های روز را نگه دارد، با کلیک روی دکمه تسک جدید اضافه کند و با فرم تابعی امتیاز کاربر را بدون خطا آپدیت نماید.',
    capstoneStarterCode: `export function FocusTaskCard() {
  const [doneCount, setDoneCount] = useState(0);
  return (
    <div className="task-card">
      <h3>تسک‌های تکمیل‌شده: {doneCount}</h3>
      <button onClick={() => setDoneCount((prev) => prev + 1)}>
        ثبت یک تسک (+۱)
      </button>
    </div>
  );
}`,
    capstoneChecklistFa: [
      'تعریف وضعیت شمارنده با useState(0)',
      'آپدیت امن بر اساس مقدار قبلی با (prev) => prev + 1',
      'اتصال رویداد onClick و نمایش زنده مقدار در JSX',
    ],
    simulatedOutput: [
      '[React Render #1] doneCount = 0',
      '> User clicked button -> setDoneCount((prev) => prev + 1)',
      '[React Render #2] doneCount = 1 ✓',
    ],
    bossExercise: {
      kind: 'fill_blank',
      exerciseType: 'fill_blank',
      id: 'ex_react4_capstone_boss',
      difficulty: 'hard',
      conceptId: 'concept_react_state',
      conceptTitleFa: 'پروژه باس: آپدیت امن شمارنده با useState',
      promptFa:
        'چالش باس: در کامپوننت کارت تسک، برای اینکه حتی در کلیک‌های پشت‌سرهم شمارنده دقیق بالا برود، فراخوانی setter را کامل کنید:',
      hintFa: 'به جای خواندن مستقیم متغیر خارجی، یک تابع فلشی با پارامتر مقدار قبلی بنویسید.',
      hintsFa: [
        'گام ۱ (سرنخ مفهومی): استفاده از فرم تابعی (Functional Updater) در useState جلوی گم‌شدن کلیک‌های سریع را می‌گیرد.',
        'گام ۲ (نقطه تمرکز): درون `setCount(...)` باید تابعی بنویسید که مقدار قبلی را بگیرد و ۱ واحد اضافه کند.',
        'گام ۳ (الگوی راهنما): الگوی دقیق `(prev) => prev + 1` است.',
      ],
      codeLanguage: 'jsx',
      beforeBlank: '<button onClick={() => setCount(',
      afterBlank: ')}>تکمیل تسک</button>',
      tokens: ['(prev) => prev + 1', 'count++', 'useState(1)', 'prev + 1'],
      correctToken: '(prev) => prev + 1',
      acceptableTokens: ['(prev) => prev + 1', 'prev => prev + 1'],
      allowTypedInput: true,
      tokenMisconceptions: {
        'count++': 'تغییر مستقیم متغیر State در React غلط است و نباید count را مستقیماً تغییر داد.',
        'useState(1)': 'useState فقط در بالای بدنه کامپوننت تعریف می‌شود، نه داخل onClick.',
        'prev + 1': 'بدون تعریف پارامتر تابع `(prev) => ...` متغیر prev شناخته شده نیست.',
      },
      successExplanationFa: 'آفرین باس جنگل React! کامپوننت شما کاملاً واکنش‌گرا و مطابق قوانین Hookها کار می‌کند.',
      repairQuestionFa: 'مزیت `setCount((prev) => prev + 1)` نسبت به `setCount(count + 1)` چیست؟',
      repairOptionsFa: [
        'همیشه تازه‌ترین مقدار State را در آپدیت‌های پشت‌سرهم می‌گیرد',
        'صفحه را از نو لود می‌کند',
        'نیازی به useState ندارد',
      ],
      repairCorrectIndex: 0,
      simplerExampleCode: 'setXp((prev) => prev + 10);',
    },
    sandboxExercise: {
      kind: 'sandbox',
      exerciseType: 'sandbox',
      id: 'ex_react4_capstone_sandbox',
      difficulty: 'hard',
      conceptId: 'concept_react_state',
      conceptTitleFa: 'سندباکس باس: کامپوننت دکمه افزاینده State در React',
      promptFa:
        'کد کامپوننت React زیر را با تعریف `useState(0)` و فراخوانی `setCount((prev) => prev + 1)` داخل `onClick` کامل کنید:',
      hintFa: 'متغیر وضعیت `const [count, setCount] = useState(0);` و هندلر `onClick={() => setCount((prev) => prev + 1)}` را بنویسید.',
      hintsFa: [
        'گام ۱ (سرنخ مفهومی): کامپوننت به یک Hook وضعیت و یک رویداد کلیک نیاز دارد.',
        'گام ۲ (نقطه تمرکز): در JSX از ویژگی `onClick` با camelCase استفاده کنید.',
        'گام ۳ (الگوی راهنما): `useState(0)` را تعریف و داخل `onClick` عبارت `setCount((prev) => prev + 1)` را فراخوانی کنید.',
      ],
      codeLanguage: 'jsx',
      previewMode: 'react',
      starterCode: `export function XpCounter() {\n  // state را تعریف کنید\n  return <button onClick={() => {}}>XP: 0</button>;\n}`,
      solutionCode: `export function XpCounter() {\n  const [count, setCount] = useState(0);\n  return <button onClick={() => setCount((prev) => prev + 1)}>XP: {count}</button>;\n}`,
      expectedOutput: 'XP: 1',
      assertions: ['useState(0)', 'setCount(', 'onClick='],
      misconceptionFa: 'مطمئن شوید `useState(0)` تعریف شده و در `onClick` از `setCount(...)` استفاده کرده‌اید.',
      successExplanationFa: 'عالی! کامپوننت React شما کاملاً استاندارد است و در پیش‌نمایش زنده رندر می‌شود.',
      repairQuestionFa: 'در JSX نام ویژگی رویداد کلیک چیست؟',
      repairOptionsFa: ['onClick', 'onclick', 'onTap'],
      repairCorrectIndex: 0,
      simplerExampleCode: 'const [xp, setXp] = useState(0);',
    },
  },
  git_lvl_2: {
    capstoneTitleFa: 'پروژه باس بندر Git: حل Merge Conflict و ثبت تاریخچه تمیز',
    capstoneBriefFa:
      'هنگام ادغام شاخه ویژگی در شاخه اصلی، نشانگرهای تداخل (<<<<<<< تا >>>>>>>) ظاهر می‌شوند. فایل را تمیز کنید، با git add مرحله‌بندی کرده و با یک کامیت و پوش سالم پروژه را ببندید.',
    capstoneStarterCode: `git checkout main
git pull origin main
git merge feat/kotlin-ui
# پس از حذف نشانگرهای تداخل و ذخیره فایل:
git add app/Theme.kt
git commit -m "resolve: keep updated Compose theme"
git push origin main`,
    capstoneChecklistFa: [
      'انتخاب کد نهایی و حذف خطوط <<<<<<<، ======= و >>>>>>>',
      'معرفی فایل حل‌شده به گیت با git add',
      'ثبت commit توضیحی و ارسال با git push origin main',
    ],
    simulatedOutput: [
      '$ git merge feat/kotlin-ui -> CONFLICT in app/Theme.kt',
      '$ git add app/Theme.kt && git commit -m "resolve: keep updated Compose theme"',
      '$ git push origin main -> [main a94e2c1] Clean merge pushed ✓',
    ],
    bossExercise: {
      kind: 'fill_blank',
      exerciseType: 'fill_blank',
      id: 'ex_git2_capstone_boss',
      difficulty: 'hard',
      conceptId: 'concept_git_branch_merge',
      conceptTitleFa: 'پروژه باس: ثبت فایل پس از حل Merge Conflict',
      promptFa:
        'چالش باس: تداخل فایل Theme.kt را در ویرایشگر پاک کردید. اولین دستور برای علامت‌گذاری اینکه فایل حل شده و آماده کامیت است چیست؟',
      hintFa: 'قبل از git commit باید تغییرات فایل حل‌شده را به Staging Area اضافه کنید.',
      hintsFa: [
        'گام ۱ (سرنخ مفهومی): در Git حل تداخل مثل هر تغییر دیگر پیش از Commit باید Stage شود.',
        'گام ۲ (نقطه تمرکز): دستور دوم بعد از `git` نام فایل `Theme.kt` را می‌گیرد.',
        'گام ۳ (الگوی راهنما): نام این دستور سه‌حرفی `add` است.',
      ],
      codeLanguage: 'bash',
      beforeBlank: '# نشانگرهای تداخل پاک شدند\ngit ',
      afterBlank: ' Theme.kt\ngit commit -m "fix: resolve theme conflict"',
      tokens: ['add', 'push', 'clone', 'init'],
      correctToken: 'add',
      acceptableTokens: ['add'],
      allowTypedInput: true,
      tokenMisconceptions: {
        push: 'تا قبل از Stage و Commit کردن حل تداخل، git push اجازه ارسال نمی‌دهد.',
        clone: 'clone برای دریافت مخزن تازه از سرور است، نه ثبت تغییر محلی.',
        init: 'init یک مخزن جدید خالی می‌سازد و برای حل تداخل کاربرد ندارد.',
      },
      successExplanationFa: 'تبریک باس بندر Git! با تسلط بر Stage، Merge Conflict و تاریخچه تمیز آماده کار تیمی هستید.',
      repairQuestionFa: 'پس از حذف نشانگرهای <<<<<<< و ======= در یک Merge Conflict چه می‌کنیم؟',
      repairOptionsFa: [
        'فایل را با git add آماده کرده و سپس git commit می‌زنیم',
        'کل پوشه پروژه را پاک می‌کنیم',
        'مستقیم git init می‌زنیم',
      ],
      repairCorrectIndex: 0,
      simplerExampleCode: 'git add Theme.kt\ngit commit -m "resolve conflict"',
    },
    sandboxExercise: {
      kind: 'sandbox',
      exerciseType: 'sandbox',
      id: 'ex_git2_capstone_sandbox',
      difficulty: 'hard',
      conceptId: 'concept_git_branch_merge',
      conceptTitleFa: 'سندباکس باس: دستورات نهایی حل تداخل و ارسال شاخه',
      promptFa:
        'توالی دستورات ترمینال Git را بنویسید تا فایل `Theme.kt` پس از حل تداخل Stage و Commit شده و به `origin main` ارسال شود:',
      hintFa: 'سه دستور `git add Theme.kt`، `git commit -m "..."` و `git push origin main` را پشت‌سرهم بنویسید.',
      hintsFa: [
        'گام ۱ (سرنخ مفهومی): ترتیب همیشه Stage → Commit → Push است.',
        'گام ۲ (نقطه تمرکز): فایل مورد نظر `Theme.kt` است و شاخه ریموت `origin main`.',
        'گام ۳ (الگوی راهنما): `git add Theme.kt` سپس `git commit -m "resolve"` و در نهایت `git push origin main`.',
      ],
      codeLanguage: 'bash',
      previewMode: 'git',
      starterCode: `# ۱. افزودن فایل حل‌شده\n# ۲. ثبت کامیت\n# ۳. ارسال به origin main\n`,
      solutionCode: `git add Theme.kt\ngit commit -m "resolve conflict"\ngit push origin main`,
      expectedOutput: 'Clean merge pushed to origin/main',
      assertions: ['git add Theme.kt', 'git commit', 'git push origin main'],
      misconceptionFa: 'هر سه مرحله `git add Theme.kt`، `git commit` و `git push origin main` باید به ترتیب حضور داشته باشند.',
      successExplanationFa: 'آفرین! تاریخچه شاخه main با موفقیت ادغام و به مخزن مرکزی ارسال شد.',
      repairQuestionFa: 'کدام دستور تغییرات ثبت‌شده با commit را به گیت‌هاب/گیت‌لب می‌فرستد؟',
      repairOptionsFa: ['git push origin main', 'git status', 'git diff'],
      repairCorrectIndex: 0,
      simplerExampleCode: 'git add . && git commit -m "done" && git push origin main',
    },
  },
};

export function enrichLevelPedagogy(level: LevelRecord): LevelRecord {
  const capstone = CAPSTONE_SPECS[level.id];
  const baseExercises = level.interactiveExercises ?? [];
  const mergedExercises = capstone
    ? [
        ...baseExercises.filter(
          (ex) => ex.id !== capstone.bossExercise.id && ex.id !== capstone.sandboxExercise.id
        ),
        capstone.bossExercise,
        capstone.sandboxExercise,
      ]
    : baseExercises;

  const enrichedExercises: InteractiveExercise[] = mergedExercises.map((ex) => {
    const hintsFa = buildThreeTierHints(ex);
    if (ex.kind === 'fill_blank') {
      return {
        ...ex,
        exerciseType: ex.kind,
        hintsFa,
        allowTypedInput: true,
      };
    }
    return {
      ...ex,
      exerciseType: ex.kind,
      hintsFa,
    };
  });

  const mentalModelKey = REGION_MENTAL_MODEL[level.regionId] ?? 'html_dom';
  const visualDiagram = level.lesson.visualDiagram ?? REGION_VISUAL_DIAGRAMS[mentalModelKey];
  const codeAnnotationsFa = buildLineAnnotations(level);
  const simulatedOutput = capstone?.simulatedOutput ?? buildDefaultSimulatedOutput(level);

  return {
    ...level,
    contentVersion: Math.max(level.contentVersion ?? 4, 5),
    isCapstone: Boolean(capstone) || Boolean(level.isCapstone),
    lesson: {
      ...level.lesson,
      mentalModelKey,
      visualDiagram,
      codeAnnotationsFa,
      simulatedOutput,
      ...(capstone
        ? {
            capstoneTitleFa: capstone.capstoneTitleFa,
            capstoneBriefFa: capstone.capstoneBriefFa,
            capstoneStarterCode: capstone.capstoneStarterCode,
            capstoneChecklistFa: capstone.capstoneChecklistFa,
          }
        : {}),
    },
    interactiveExercises: enrichedExercises,
  };
}
