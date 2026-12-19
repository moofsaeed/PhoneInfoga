import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { METHOD } from "@/lib/method";

export const metadata: Metadata = {
  title: "المنهج العلمي",
  description: "الأبحاث التي بُنيت عليها خطوات «اقرأ لتتكلم»: المدخلات المفهومة، الإنتاج، الترديد، الاسترجاع، والتكرار المتباعد.",
};

const PRINCIPLES = [
  {
    title: "مدخلات تفهمها",
    body: "نحو ٩٥–٩٧٪ من كلمات كل نص شائعة لمستواها، وهو النطاق الذي تربطه الأبحاث بالفهم الجيد للنص. لذلك تتعلّم الكلمات الجديدة من سياق مفهوم.",
    source: "Hu & Nation (2000)",
  },
  {
    title: "تستعمل الكلمة، لا تحفظها فقط",
    body: "القاعدة الأساسية: كل كلمة جديدة تقولها في نفس الجلسة. الإنتاج يكشف لك ما ينقصك، واستعمال الكلمة في جملة من عندك من أقوى طرق تثبيتها.",
    source: "Swain (1985)؛ Laufer & Hulstijn (2001)",
  },
  {
    title: "الترديد بعد الفهم",
    body: "تستمع وتجيب عن أسئلة الفهم أولًا، ثم تردّد. الأبحاث تُظهر أن الترديد يحسّن إدراك الكلام والاستماع، وأن فائدته أكبر بعد فهم المحتوى.",
    source: "Hamada (2018)",
  },
  {
    title: "تصحيح فوري",
    body: "في خطوة «تحدّث» تحصل على تصحيح لإجابتك ودرجة. التغذية الراجعة التصحيحية تساعد المتعلّم على ملاحظة أخطائه وإصلاحها.",
    source: "Lyster & Ranta (1997)",
  },
  {
    title: "مراجعة متباعدة بالاسترجاع",
    body: "الكلمة تعود إليك بعد ١ ثم ٣ ثم ٧ ثم ١٦ ثم ٣٥ يومًا، وتتذكّرها من معناها بدل أن تقرأها فقط. التوزيع على الأيام والاسترجاع يحفظان أفضل من التكرار المكثّف.",
    source: "Cepeda et al. (2006)؛ Roediger & Karpicke (2006)",
  },
  {
    title: "عادة يومية صغيرة",
    body: "هدف يومي تختاره بنفسك، وسلسلة أيام تسامحك في يوم واحد كل أسبوع. تكوين العادة يأخذ أسابيع، ويوم ضائع واحد لا يهدمها.",
    source: "Lally et al. (2010)؛ Ryan & Deci (2000)",
  },
];

const SOURCES = [
  "Council of Europe (2020). Common European Framework of Reference for Languages: Companion volume.",
  "Nation, I. S. P., & Newton, J. (2009). Teaching ESL/EFL Listening and Speaking. Routledge.",
  "Swain, M. (1985). Communicative competence: Some roles of comprehensible input and comprehensible output in its development.",
  "Laufer, B., & Hulstijn, J. (2001). Incidental vocabulary acquisition in a second language. Applied Linguistics, 22(1), 1–26.",
  "Hu, M., & Nation, I. S. P. (2000). Unknown vocabulary density and reading comprehension. Reading in a Foreign Language, 13(1).",
  "Webb, S. (2007). The effects of repetition on vocabulary knowledge. Applied Linguistics, 28(1), 46–65.",
  "Hamada, Y. (2018). Shadowing: What is it? How to use it. Where will it go? RELC Journal.",
  "Lyster, R., & Ranta, L. (1997). Corrective feedback and learner uptake. Studies in Second Language Acquisition, 19(1), 37–66.",
  "Cepeda, N. J., et al. (2006). Distributed practice in verbal recall tasks. Psychological Bulletin, 132(3), 354–380.",
  "Roediger, H. L., & Karpicke, J. D. (2006). Test-enhanced learning. Psychological Science, 17(3), 249–255.",
  "Lally, P., et al. (2010). How are habits formed. European Journal of Social Psychology, 40(6), 998–1009.",
  "Ryan, R. M., & Deci, E. L. (2000). Self-determination theory. American Psychologist, 55(1), 68–78.",
  "North, B., Ortega, Á., & Sheehan, S. (2010). British Council – EAQUALS Core Inventory for General English. British Council / EAQUALS.",
  "O'Keeffe, A., & Mark, G. (2017). The English Grammar Profile of learner competence. International Journal of Corpus Linguistics, 22(4), 457–489.",
  "Capel, A. (2015). The English Vocabulary Profile. In J. Harrison & F. Barker (Eds.), English Profile in Practice. Cambridge University Press.",
  "Alderson, J. C. (2005). Diagnosing Foreign Language Proficiency: The Interface between Learning and Assessment. Continuum.",
  "Ross, S. (1998). Self-assessment in second language testing: A meta-analysis. Language Testing, 15(1), 1–20.",
  "Luecht, R. M., & Nungester, R. J. (1998). Some practical examples of computer-adaptive sequential testing. Journal of Educational Measurement, 35(3), 229–249.",
  "Hughes, A. (2003). Testing for Language Teachers (2nd ed.). Cambridge University Press.",
  "Nation, I. S. P. (2013). Learning Vocabulary in Another Language (2nd ed.). Cambridge University Press.",
  "Laufer, B., & Goldstein, Z. (2004). Testing vocabulary knowledge: Size, strength, and computer adaptiveness. Language Learning, 54(3), 399–436.",
  "Butler, A. C., & Roediger, H. L. (2008). Feedback enhances the positive effects and reduces the negative effects of multiple-choice testing. Memory & Cognition, 36(3), 604–616.",
  "Guskey, T. R. (2007). Closing achievement gaps: Revisiting Benjamin S. Bloom's \"Learning for Mastery\". Journal of Advanced Academics, 19(1), 8–31.",
];

const BOOK_TESTS = [
  {
    title: "يقيس ما دُرِّس فعلًا",
    body: "اختبار تحصيلي: كل أسئلته من كلمات الكتاب وأمثلته ونصوصه، ولكل درس سؤال واحد على الأقل. لذلك يقيس ما تعلّمته في هذا الكتاب، لا مستواك العام.",
  },
  {
    title: "من التعرّف إلى التذكّر",
    body: "يبدأ بمعنى الكلمة، ثم الكلمة في جملتها، ثم سماعها، ثم كتابتها من معناها العربي، وهي أصعب درجة في معرفة الكلمة. ويختم بأسئلة فهم من نصوص الكتاب.",
  },
  {
    title: "الاختبار نفسه يقوّي الذاكرة",
    body: "استرجاع الكلمات من الذاكرة يثبّتها أكثر من إعادة قراءتها. بعد الاختبار ترى الإجابة الصحيحة لكل خطأ، فهذا ما يجعل الاختبار يعلّم.",
  },
  {
    title: "راجع ثم أعد المحاولة",
    body: "النجاح من ٧٠٪. إن لم تصل إليه، يقترح الاختبار الدروس التي أخطأت فيها لتراجعها، ثم تعيد بأسئلة جديدة. هذا أسلوب «التعلّم حتى الإتقان».",
  },
];

const PLACEMENT = [
  {
    title: "ثمانية مستويات من الإطار الأوروبي",
    body: "التمهيدي (Pre-A1) وA1 للمبتدئين، ثم A2 حتى C1. المستويان التمهيدي و«الزائد» (B1+ وB2+) من الطبعة المرافقة للإطار (2020).",
  },
  {
    title: "أسئلة من كل مستوى",
    body: "لكل مستوى بنك أسئلة في المفردات والقواعد والقراءة والاستماع. القواعد مأخوذة من «ملف القواعد الإنجليزية» وقائمة المحتوى الأساسي، والمفردات من «ملف المفردات الإنجليزية».",
  },
  {
    title: "اختبار متكيّف على مراحل",
    body: "يبدأ من المستوى الذي تختاره في سؤال التقييم الذاتي، وكل مرحلة خمسة أسئلة. أربع إجابات صحيحة تعني الإتقان فيرتفع المستوى، وإلا ينخفض. هكذا تكفي غالبًا ١٠–٢٠ سؤالًا بدل اختبار طويل.",
  },
  {
    title: "تبدأ من أول مستوى لم تتقنه",
    body: "النتيجة هي المستوى الذي فيه ما تتعلّمه: فوق ما تتقنه مباشرة. زر «لا أعرف» يقلّل التخمين فتكون النتيجة أدق، والاختبار اختياري ويمكن إعادته.",
  },
];

export default function MethodPage() {
  return (
    <div className="space-y-12">
      <section className="hero-band px-5 py-8 sm:px-10 sm:py-12">
        <p className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-sm font-medium text-muted">
          <Icon name="flask" className="h-4 w-4" />
          مبني على الأبحاث
        </p>
        <h1 className="mt-3 max-w-3xl text-3xl font-bold sm:text-5xl">لماذا تنجح هذه الطريقة؟</h1>
        <p className="mt-4 max-w-2xl text-lg text-muted">
          كل خطوة في الدرس لها سبب من أبحاث تعلّم اللغات وعلم الذاكرة. المستويات مرتّبة حسب الإطار الأوروبي المرجعي (CEFR) من المستوى التمهيدي (Pre-A1) إلى C1.
        </p>
      </section>

      <section aria-labelledby="principles-title">
        <h2 id="principles-title" className="text-2xl font-bold sm:text-3xl">
          ست قواعد من الأبحاث
        </h2>
        <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {PRINCIPLES.map((p) => (
            <li key={p.title} className="card p-5">
              <h3 className="text-lg font-bold">{p.title}</h3>
              <p className="mt-2 text-muted">{p.body}</p>
              <p className="en mt-3 text-sm font-medium text-ink">{p.source}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="strands-title">
        <h2 id="strands-title" className="text-2xl font-bold sm:text-3xl">
          خطوات الدرس الست
        </h2>
        <p className="mt-2 text-muted">
          إطار «الخيوط الأربعة» (Nation & Newton) يوزّع التعلّم على: مدخلات بالمعنى، وإنتاج بالمعنى، وتركيز على اللغة، وطلاقة. كل خطوة تخدم واحدًا منها:
        </p>
        <ol className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {METHOD.map((step, i) => (
            <li key={step.id} className="card flex gap-4 p-5">
              <span aria-hidden="true" className="en grid h-10 w-10 shrink-0 place-items-center rounded-full bg-ink font-display font-bold text-ground">
                {i + 1}
              </span>
              <div>
                <h3 className="font-bold">{step.title}</h3>
                <p className="mt-1 text-sm text-muted">{step.description}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section id="placement" aria-labelledby="placement-title" className="scroll-mt-24">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <h2 id="placement-title" className="text-2xl font-bold sm:text-3xl">
            كيف بُني اختبار تحديد المستوى؟
          </h2>
          <Link href="/placement" className="inline-flex min-h-11 items-center gap-1 font-semibold underline-offset-4 hover:underline">
            <Icon name="target" />
            جرّب الاختبار
          </Link>
        </div>
        <ul className="mt-6 grid gap-3 sm:grid-cols-2">
          {PLACEMENT.map((p) => (
            <li key={p.title} className="card p-5">
              <h3 className="text-lg font-bold">{p.title}</h3>
              <p className="mt-2 text-muted">{p.body}</p>
            </li>
          ))}
        </ul>
      </section>

      <section id="book-tests" aria-labelledby="book-tests-title" className="scroll-mt-24">
        <h2 id="book-tests-title" className="text-2xl font-bold sm:text-3xl">
          اختبار نهاية كل كتاب
        </h2>
        <p className="mt-2 text-muted">في آخر كل كتاب (16 كتابًا من التمهيدي حتى C1) اختبار من ٢٠ سؤالًا يقيس ما تذكّرته من دروسه العشرة.</p>
        <ul className="mt-6 grid gap-3 sm:grid-cols-2">
          {BOOK_TESTS.map((p) => (
            <li key={p.title} className="card p-5">
              <h3 className="text-lg font-bold">{p.title}</h3>
              <p className="mt-2 text-muted">{p.body}</p>
            </li>
          ))}
        </ul>
      </section>

      <section id="sources" aria-labelledby="sources-title" className="card scroll-mt-24 p-5 sm:p-8">
        <h2 id="sources-title" className="text-xl font-bold">
          المصادر
        </h2>
        <ul className="en mt-4 space-y-2 text-sm text-muted">
          {SOURCES.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
      </section>

      <div className="flex flex-wrap gap-3">
        <Link href="/lessons" className="btn btn-primary">
          ابدأ التعلّم
          <Icon name="next" />
        </Link>
        <Link href="/review" className="btn btn-secondary">
          مراجعة الكلمات
        </Link>
      </div>
    </div>
  );
}
