export interface SampleProgram {
  id: string;
  titleRoman: string;
  titleUrdu: string;
  romanCode: string;
  urduCode: string;
}

export const SAMPLE_PROGRAMS: SampleProgram[] = [
  {
    id: 'fibonacci',
    titleRoman: 'Fibonacci & Functions',
    titleUrdu: 'فبوناچی اور فنکشنز',
    romanCode: `# Zaban Python-Style: Fibonacci Silsila
hadd = 8

kaam fibonacci(n):
  agar n <= 1:
    wapas n
  wapas fibonacci(n - 1) + fibonacci(n - 2)

likho("Fibonacci Silsila (0 se", hadd - 1, "tak):")

har i mein tak(hadd):
  qimat = fibonacci(i)
  likho("Adad", i, "=", qimat)`,
    urduCode: `# زبان پائتھون طرز: فبوناچی سلسلہ
حد = ۸

کام فبوناچی(ن):
  اگر ن <= ۱:
    واپس ن
  واپس فبوناچی(ن - ۱) + فبوناچی(ن - ۲)

لکھو("فبوناچی سلسلہ (۰ سے", حد - ۱, "تک):")

ہر شمار میں تک(حد):
  قیمت = فبوناچی(شمار)
  لکھو("عدد", شمار, "=", قیمت)`,
  },
  {
    id: 'grades',
    titleRoman: 'Grade Evaluator',
    titleUrdu: 'نمبروں کا نتیجہ',
    romanCode: `# Talib-e-Ilm ke Nataij ka Tajziya
naam = "Ayesha Khan"
marks = [88, 92, 79, 95, 84]
kul = 0

har m mein marks:
  kul = kul + m

ausat = kul / lambai(marks)
likho("Talib-e-Ilm:", naam)
likho("Kul Marks:", kul, "| Ausat:", ausat)

agar ausat >= 90:
  likho("Darja: Mumtaz (A+)")
warna agar ausat >= 80:
  likho("Darja: Bahut Acha (A)")
warna:
  likho("Darja: Kamyab (B)")`,
    urduCode: `# طالب علم کے نتائج کا تجزیہ
نام = "عائشہ خان"
نمبرز = [۸۸، ۹۲، ۷۹، ۹۵، ۸۴]
کل = ۰

ہر عدد_نشان میں نمبرز:
  کل = کل + عدد_نشان

اوسط = کل / لمبائی(نمبرز)
لکھو("طالب علم:", نام)
لکھو("کل نمبر:", کل, "| اوسط:", اوسط)

اگر اوسط >= ۹۰:
  لکھو("درجہ: ممتاز (A+)")
ورنہ اگر اوسط >= ۸۰:
  لکھو("درجہ: بہت اچھا (A)")
ورنہ:
  لکھو("درجہ: کامیاب (B)")`,
  },
  {
    id: 'primes',
    titleRoman: 'Prime Number Finder',
    titleUrdu: 'مفرد اعداد کی تلاش',
    romanCode: `# 2 se 30 tak Mufrad (Prime) Adad
kaam kyaMufradHai(num):
  agar num < 2:
    wapas jhoot
  d = 2
  jabtak d * d <= num:
    agar num % d == 0:
      wapas jhoot
    d = d + 1
  wapas sach

mufradList = []
har n mein tak(2, 31):
  agar kyaMufradHai(n):
    jodo(mufradList, n)

likho("Mufrad Adad (Primes):", mufradList)
likho("Kul Tadaad:", lambai(mufradList))`,
    urduCode: `# ۲ سے ۳۰ تک مفرد اعداد کی تلاش
کام کیا_مفرد_ہے(نمبر):
  اگر نمبر < ۲:
    واپس جھوٹ
  تقسیم = ۲
  جبتک تقسیم * تقسیم <= نمبر:
    اگر نمبر % تقسیم == ۰:
      واپس جھوٹ
    تقسیم = تقسیم + ۱
  واپس سچ

مفرد_فہرست = []
ہر ن میں تک(۲، ۳۱):
  اگر کیا_مفرد_ہے(ن):
    جوڑو(مفرد_فہرست، ن)

لکھو("مفرد اعداد:", مفرد_فہرست)
لکھو("کل تعداد:", لمبائی(مفرد_فہرست))`,
  },
  {
    id: 'interactive',
    titleRoman: 'Interactive Input Demo',
    titleUrdu: 'ان پٹ اور حساب کتاب',
    romanCode: `# Pucho (Input) aur Shart ka Istemal
user = pucho("Apna naam likhein:")
umar = pucho("Apni umar likhein:")

likho("Khush amdeed,", user)

agar adad(umar) >= 18:
  likho("Aap baligh hain aur voting ke ahl hain.")
warna:
  baqi = 18 - adad(umar)
  likho("Aap", baqi, "saal baad ahl honge.")`,
    urduCode: `# پوچھو (ان پٹ) اور شرط کا استعمال
صارف = پوچھو("اپنا نام لکھیں:")
عمر = پوچھو("اپنی عمر لکھیں:")

لکھو("خوش آمدید،", صارف)

اگر عدد(عمر) >= ۱۸:
  لکھو("آپ بالغ ہیں اور ووٹ دینے کے اہل ہیں۔")
ورنہ:
  باقی = ۱۸ - عدد(عمر)
  لکھو("آپ", باقی, "سال بعد اہل ہوں گے۔")`,
  },
  {
    id: 'buggy',
    titleRoman: 'Syntax Error Demo (Debug)',
    titleUrdu: 'نحوی غلطی کا نمونہ',
    romanCode: `# Is code mein kuch syntax ghaltiyan hain - AI Debugger se theek karein!
qeemat = 150
tax = 0.17

kaam kulHisab(raqam, sharah)
  izafa = raqam * sharah
wapas raqam + izafa

agar qeemat > 100
  likho("Kul Raqam:", kulHisab(qeemat, tax))`,
    urduCode: `# اس کوڈ میں کچھ نحوی غلطیاں ہیں - AI ڈیبگر سے درست کریں!
قیمت = ۱۵۰
ٹیکس = ۰٫۱۷

کام کل_حساب(رقم، شرح)
  اضافہ = رقم * شرح
واپس رقم + اضافہ

اگر قیمت > ۱۰۰
  لکھو("کل رقم:", کل_حساب(قیمت، ٹیکس))`,
  },
];
