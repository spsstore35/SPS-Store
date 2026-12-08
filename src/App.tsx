import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Captcha, captchaEnabled } from './captcha';
import { PhoneField } from './PhoneField';
import { DEFAULT_PHONE_COUNTRY, validatePhone } from './phoneCountries';
import coverUrl from './assets/cover.jpg';
import logoUrl from './assets/logo.png';
import teamUrl from './assets/team.jpg';

const SUPABASE_URL =
  (import.meta as any).env?.VITE_SUPABASE_URL || 'https://tvlfxyfbyhotqgigurec.supabase.co';
const ANON = (import.meta as any).env?.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR2bGZ4eWZieWhvdHFnaWd1cmVjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTI5NTg3MjAsImV4cCI6MjEwODUzNDcyMH0.st0wVPcahaEhl1pA0MslvyduQZSo9Bu_rMWboG1LGJo';
const ENDPOINT = (import.meta as any).env?.VITE_ORDER_ENDPOINT || `${SUPABASE_URL}/functions/v1/public-order`;
const WHATSAPP = '+201215556301';
const WA_LINK = 'https://wa.me/201215556301';
const INSTAPAY_NUMBER = '01222454559';
const INSTAPAY_NAME = 'Evon Michel';

const fmt = (str: string, v: Record<string, string | number>) =>
  str.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ''));

interface Variant { id: string; size: string; color: string; hex: string }
interface Item {
  id: string; name: string; price: number; images: string[]; description: string | null;
  required_pct: number; size_chart: string | null; variants: Variant[];
}
interface CartLine { variantId: string; item: Item; variant: Variant; qty: number }
type Pay = 'cash' | 'instapay';
type Lang = 'en' | 'ar';

async function call(body: unknown): Promise<any> {
  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: ANON, Authorization: `Bearer ${ANON}` },
    body: JSON.stringify(body),
  });
  let data: any = {};
  try { data = await res.json(); } catch (_) { /* ignore */ }
  return { ok: res.ok, data };
}

const imagesOf = (v: unknown): string[] => {
  if (typeof v !== 'string' || !v) return [];
  if (v.trim().startsWith('[')) {
    try { const a = JSON.parse(v); return Array.isArray(a) ? a.filter((x) => typeof x === 'string') : []; } catch (_) { return []; }
  }
  return [v];
};
const CATS = ['clothes', 'foulards', 'accessories'] as const;
type Cat = (typeof CATS)[number];
const CAT_KEY: Record<Cat, string> = { clothes: 'catClothes', foulards: 'catFoulards', accessories: 'catAccessories' };
// Antony (voice note, 1 Dec 2026): 3ashera 1 = Zahrat + Morshedat, 3ashera 2 = Ashbal + Kashafeen.
const TROOPS_BY_MAG: Record<string, { v: string; k: string }[]> = {
  '3ashera 1': [{ v: 'Zahrat', k: 'trZahrat' }, { v: 'Morshedat', k: 'trMorshedat' }, { v: '3ashera 1', k: 'ash1' }],
  '3ashera 2': [{ v: 'Ashbal', k: 'trAshbal' }, { v: 'Kashafeen', k: 'trKashafeen' }, { v: '3ashera 2', k: 'ash2' }],
};
// Antony (voice notes, 1 Dec 2026): extra follow-up question after Fare2, labels in words,
// saved with the order in the team field.
const FOLLOWUP_BY_TROOP: Record<string, { qk: string; opts: { v: string; k: string }[] }> = {
  Kashafeen: { qk: 'fqFare2', opts: [{ v: 'Fare2 1', k: 'fqF1' }, { v: 'Fare2 2', k: 'fqF2' }] },
  Ashbal: { qk: 'fqAshBal', opts: [{ v: 'Ash', k: 'fqAsh' }, { v: 'Bal', k: 'fqBal' }] },
  Zahrat: { qk: 'fqBouqa', opts: [{ v: 'Bouqa 1', k: 'fqB1' }, { v: 'Bouqa 2', k: 'fqB2' }, { v: 'Bouqa 3', k: 'fqB3' }] },
  Morshedat: { qk: 'fqMag', opts: [{ v: 'Magmo3a A', k: 'fqMA' }, { v: 'Magmo3a B', k: 'fqMB' }, { v: 'Magmo3a C', k: 'fqMC' }] },
};

const catOf = (it: Item): Cat => {
  const n = it.name.toLowerCase();
  if (/فولار|foulard|folar|scarf/.test(n)) return 'foulards';
  if (/تيشيرت|قميص|أميس|t-?shirt|shirt|chemise|amees|hoodie|هودي|بلوفر|جاكيت|jacket/.test(n)) return 'clothes';
  return 'accessories';
};

const vLabel = (v: Variant) =>
  [v.size && v.size !== 'One Size' ? v.size : '', v.color && v.color !== 'Standard' ? v.color : '']
    .filter(Boolean).join(' · ') || 'Standard';

const T: Record<Lang, Record<string, string>> = {
  en: {
    brand: 'SPS Store', heroBrand: 'SPS STORE', tagline: 'St. Paul Scouts',
    itemsTitle: 'Items for sale', yourOrder: 'Your order', yourDetails: 'Your details', review: 'Review and send',
    cartTitle: 'Your cart', checkoutTitle: 'Checkout', proceed: 'Proceed to checkout',
    back: 'Back to store', backCart: 'Back to cart', browse: 'Browse items', chooseFare2: 'Choose…',
    trZahrat: 'Zahrat', trMorshedat: 'Morshedat', trAshbal: 'Ashbal', trKashafeen: 'Kashafeen',
    mag1: 'Magmo3a 1', mag2: 'Magmo3a 2', viewCart: 'View cart',
    name: 'Full name', phone: 'Phone number',
    magmo3a: 'Magmo3a', chooseMag: 'Choose…', ash1: '3ashera 1', ash2: '3ashera 2',
    fare2: 'Fare2 (team name)', raht: 'Raht / Tale3a name',
    fqFare2: 'Fare2 1 or Fare2 2?', fqF1: 'Fare2 1', fqF2: 'Fare2 2',
    fqAshBal: 'Ash or Bal?', fqAsh: 'Ash', fqBal: 'Bal',
    fqBouqa: 'Bouqa 1, 2 or 3?', fqB1: 'Bouqa 1', fqB2: 'Bouqa 2', fqB3: 'Bouqa 3',
    fqMag: 'Magmo3a A, B or C?', fqMA: 'Magmo3a A', fqMB: 'Magmo3a B', fqMC: 'Magmo3a C',
    backHome: 'Back to store home',
    menu: 'Menu', mHome: 'Home', mAbout: 'About Us', mCart: 'View cart',
    aboutTitle: 'About Us',
    aboutP1: 'Welcome to our SPS online store! We are proud to serve the SPS Scout Team of Saint Mary Church, providing clothing and accessories tailored to your needs. For 35 years, our store has been a trusted destination for everything related to the scout team, and now we are excited to bring our services online.',
    aboutP2: 'Our goal is to make your ordering process as easy and convenient as possible. Through this website, you can browse our collection, view the items you are purchasing, and place your orders seamlessly, all from the comfort of your home.',
    aboutP3: 'We are committed to delivering your orders quickly and ensuring we meet your needs with high-quality, essential products for the SPS Scout Team. This website is designed with you in mind, so you can focus on what matters most while we take care of the rest.',
    aboutP4: 'Thank you for choosing us to be part of your journey for over three decades. We look forward to serving you online!',
    storeTeam: 'Store Team', alwaysHere: 'ديما في خدمتكم',
    helpTitle: 'Still need help?',
    helpText: 'If you have any questions about your order, encounter an issue, or need assistance, please reach out to us on WhatsApp. Tap the button below to contact us directly. Pickup is from the church.',
    contactUs: 'Contact Us',
    loading: 'Loading…', loadErr: 'Could not load the page. Please refresh.', closed: 'Orders are closed right now.', none: 'No items are open right now.',
    addedTag: 'added', payNow: 'Pay {p}% now', photos: 'photos', sizeChart: 'Size chart', chooseSize: 'Choose size / colour',
    add: '+ Add to my order', empty: 'Nothing added yet. Add an item above.', each: 'each',
    total: 'Total', toPay: 'To pay now', howPay: 'How will you pay?', cash: 'Cash', instapay: 'Instapay',
    instaNum: 'Instapay number', instaName: 'Account name', instaCopy: 'Copy', instaCopied: 'Copied',
    instaTitle: 'Pay by Instapay',
    instaText: 'After you send the order, pay {a} by Instapay, then send the transfer screenshot on WhatsApp to {w} with your name and order number.',
    cashText: 'You will pay cash. After you send the order, message us on WhatsApp {w} to arrange it.',
    pickup: 'Pickup: you collect your order yourself from the church. No delivery address needed.',
    send: 'Send my order', sending: 'Sending…', note: 'Your order counts only after we confirm your payment.',
    items1: 'item', itemsN: 'items',
    eName: 'Please type your name.', ePhone: 'Please type a valid phone number.',
    eMag: 'Please choose your Magmo3a.', eFare2: 'Please choose your Fare2 (team).', eRaht: 'Please type your Raht / Tale3a name.', eExtra: 'Please answer the extra question.', chooseMagFirst: 'Please choose the group first',
    eCart: 'Please add at least one item.', ePay: 'Please choose how you will pay: Cash or Instapay.', eCaptcha: 'Please complete the "I am human" check.',
    eGeneric: 'Something went wrong. Please try again.', eRate: 'Too many orders. Please try again later.', eItem: 'One of the items is not available anymore. Please refresh the page.',
    doneTitle: 'Order received', orderNo: 'Order number', next: 'Next step: pay by Instapay',
    i1: 'Pay {a} by Instapay.', i2: 'Take a screenshot of the transfer.', i3: 'Send it on WhatsApp to {w} with your name and order number.',
    cashTitle: 'You chose to pay cash', cashDone: 'Please send your name and order number {n} on WhatsApp to {w} and we will arrange the cash payment with you.',
    countsAfter: 'Your order counts only after we check your payment.', countsAfterCash: 'Your order counts only after we receive your payment.',
    wa: 'Open WhatsApp', close: 'Close', enlarge: 'Enlarge photo', lang: 'العربية', egp: 'EGP', photosOf: 'of', prevPhoto: 'Previous photo', nextPhoto: 'Next photo',
    catClothes: 'Clothes', catFoulards: 'Foulards', catAccessories: 'Accessories',
    viewOptions: 'View options', addCart: 'Add to cart', cartLabel: 'Cart', footerTag: 'The official SPS store. Pickup from the church.',
  },
  ar: {
    brand: 'متجر SPS', heroBrand: 'SPS STORE', tagline: 'كشافة بولس الرسول',
    itemsTitle: 'المنتجات المتاحة', yourOrder: 'طلبك', yourDetails: 'بياناتك', review: 'راجع وابعت الطلب',
    cartTitle: 'عربة التسوق', checkoutTitle: 'إتمام الطلب', proceed: 'إتمام الطلب',
    back: 'رجوع للمتجر', backCart: 'رجوع للعربة', browse: 'اتفرج على المنتجات', chooseFare2: 'اختار…',
    trZahrat: 'زهرات', trMorshedat: 'مرشدات', trAshbal: 'أشبال', trKashafeen: 'كشافة',
    mag1: 'مجموعة 1', mag2: 'مجموعة 2', viewCart: 'عرض السلة',
    name: 'الاسم بالكامل', phone: 'رقم التليفون',
    magmo3a: 'المجموعة', chooseMag: 'اختار…', ash1: 'عشيرة 1', ash2: 'عشيرة 2',
    fare2: 'الفريق (اسم الفريق)', raht: 'اسم الرهط / الطليعة',
    fqFare2: 'فريق ١ ولا فريق ٢؟', fqF1: 'فريق ١', fqF2: 'فريق ٢',
    fqAshBal: 'أش ولا بال؟', fqAsh: 'أش', fqBal: 'بال',
    fqBouqa: 'باقة 1 ولا 2 ولا 3؟', fqB1: 'باقة ١', fqB2: 'باقة ٢', fqB3: 'باقة ٣',
    fqMag: 'مجموعة A ولا B ولا C؟', fqMA: 'مجموعة A', fqMB: 'مجموعة B', fqMC: 'مجموعة C',
    backHome: 'رجوع لصفحة المتجر',
    menu: 'القائمة', mHome: 'الرئيسية', mAbout: 'من نحن', mCart: 'عرض السلة',
    aboutTitle: 'من نحن',
    aboutP1: 'أهلاً بيكم في متجر SPS أونلاين! احنا فخورين إننا بنخدم فريق كشافة SPS التابع لكنيسة السيدة العذراء مريم، وبنوفر ليكم الملابس والإكسسوارات المناسبة لاحتياجاتكم. من 35 سنة ومتجرنا هو المكان الموثوق لكل ما يخص الفريق الكشفي، ودلوقتي مبسوطين إننا بنقدم خدماتنا أونلاين.',
    aboutP2: 'هدفنا إننا نخلي طلبك أسهل وأسرع حاجة ممكنة. من خلال الموقع ده تقدر تتفرج على المنتجات، وتشوف تفاصيل كل حاجة، وتعمل طلبك بكل سهولة وأنت في بيتك.',
    aboutP3: 'احنا ملتزمين إننا نوصل طلباتكم بسرعة وبأعلى جودة من المنتجات الأساسية لفريق كشافة SPS. الموقع ده معمول ليكم، عشان تركزوا على الأهم واحنا نهتم بالباقي.',
    aboutP4: 'شكراً إنكم اخترتمونا نكون جزء من رحلتكم على مدار أكتر من 30 سنة. مستنيين نخدمكم أونلاين!',
    storeTeam: 'فريق المتجر', alwaysHere: 'ديما في خدمتكم',
    helpTitle: 'لسه محتاج مساعدة؟',
    helpText: 'لو عندك أي سؤال عن طلبك، أو واجهتك مشكلة، أو محتاج مساعدة، كلمنا على واتساب. دوس على الزرار تحت عشان تكلمنا مباشرة. الاستلام من الكنيسة.',
    contactUs: 'كلمنا',
    loading: 'جاري التحميل…', loadErr: 'مقدرناش نحمل الصفحة. حاول تعمل تحديث.', closed: 'الطلبات مقفولة حاليا.', none: 'مفيش منتجات متاحة حاليا.',
    addedTag: 'تمت الإضافة', payNow: 'ادفع {p}% دلوقتي', photos: 'صور', sizeChart: 'جدول المقاسات', chooseSize: 'اختار المقاس / اللون',
    add: '+ أضف لطلبي', empty: 'لسه مضفتش حاجة. أضف منتج من فوق.', each: 'للقطعة',
    total: 'الإجمالي', toPay: 'المطلوب دفعه دلوقتي', howPay: 'هتدفع إزاي؟', cash: 'كاش', instapay: 'إنستاباي',
    instaNum: 'رقم إنستاباي', instaName: 'اسم الحساب', instaCopy: 'نسخ', instaCopied: 'تم النسخ',
    instaTitle: 'الدفع بإنستاباي',
    instaText: 'بعد ما تبعت الطلب، ادفع {a} بإنستاباي، وبعدين ابعت صورة التحويل على واتساب على {w} مع اسمك ورقم الطلب.',
    cashText: 'هتدفع كاش. بعد ما تبعت الطلب، كلمنا على واتساب {w} عشان نرتب معاك.',
    pickup: 'الاستلام: هتستلم طلبك بنفسك من الكنيسة. مفيش عنوان مطلوب.',
    send: 'ابعت الطلب', sending: 'جاري الإرسال…', note: 'طلبك بيتحسب بس بعد ما نتأكد من الدفع.',
    items1: 'منتج', itemsN: 'منتجات',
    eName: 'اكتب اسمك من فضلك.', ePhone: 'اكتب رقم تليفون صحيح.',
    eMag: 'اختار المجموعة.', eFare2: 'اختار الفريق.', eRaht: 'اكتب اسم الرهط / الطليعة.', eExtra: 'جاوب على السؤال الإضافي.', chooseMagFirst: 'برجاء اختيار المجموعة أولاً',
    eCart: 'اختار منتج واحد على الأقل.', ePay: 'اختار طريقة الدفع: كاش أو إنستاباي.', eCaptcha: 'أكمل خانة "أنا مش روبوت".',
    eGeneric: 'حصلت مشكلة. حاول تاني.', eRate: 'طلبات كتير. حاول تاني بعد شوية.', eItem: 'منتج من اللي اخترتهم مبقاش متاح. اعمل تحديث للصفحة.',
    doneTitle: 'تم استلام طلبك', orderNo: 'رقم الطلب', next: 'الخطوة الجاية: الدفع بإنستاباي',
    i1: 'ادفع {a} بإنستاباي.', i2: 'خد صورة (سكرين شوت) للتحويل.', i3: 'ابعتها على واتساب على {w} مع اسمك ورقم الطلب.',
    cashTitle: 'اخترت الدفع كاش', cashDone: 'ابعت اسمك ورقم الطلب {n} على واتساب على {w} ونرتب معاك الدفع كاش.',
    countsAfter: 'طلبك بيتحسب بس بعد ما نتأكد من الدفع.', countsAfterCash: 'طلبك بيتحسب بس بعد ما نستلم الدفع.',
    wa: 'افتح واتساب', close: 'إغلاق', enlarge: 'كبّر الصورة', lang: 'English', egp: 'جنيه', photosOf: 'من', prevPhoto: 'الصورة السابقة', nextPhoto: 'الصورة التالية',
    catClothes: 'ملابس', catFoulards: 'فولارات', catAccessories: 'إكسسوارات',
    viewOptions: 'عرض الخيارات', addCart: 'أضف إلى عربة التسوق', cartLabel: 'عربة التسوق', footerTag: 'المتجر الرسمي لكشافة بولس الرسول. الاستلام من الكنيسة.',
  },
};

const ERR_KEYS: Record<string, string> = {
  closed: 'closed', rate: 'eRate', captcha: 'eCaptcha', bad_name: 'eName', bad_phone: 'ePhone',
  bad_ashira: 'eMag', bad_team: 'eRaht', bad_payment: 'ePay', bad_items: 'eCart', bad_item: 'eItem',
};

const App: React.FC = () => {
  const [lang, setLang] = useState<Lang>('en');
  const t = (k: string, v?: Record<string, string | number>) => fmt(T[lang][k] || k, v || {});

  const [loading, setLoading] = useState(true);
  const [loadErr, setLoadErr] = useState(false);
  const [open, setOpen] = useState(true);
  const [items, setItems] = useState<Item[]>([]);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [pick, setPick] = useState<Record<string, string>>({});
  const [name, setName] = useState('');
  const [phoneCountry, setPhoneCountry] = useState(DEFAULT_PHONE_COUNTRY);
  const [phone, setPhone] = useState('');
  const [magmo3a, setMagmo3a] = useState('');
  const [fare2, setFare2] = useState('');
  const [raht, setRaht] = useState('');
  const [extra, setExtra] = useState('');
  const [website, setWebsite] = useState(''); // honeypot
  const [pay, setPay] = useState<Pay | ''>('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [done, setDone] = useState<{ order_number: string; total: number; required: number; pay: Pay } | null>(null);
  const [capKey, setCapKey] = useState(0);
  const tokenRef = useRef('');
  const [copied, setCopied] = useState(false);
  const instaNumRef = useRef<HTMLInputElement | null>(null);
  const [photos, setPhotos] = useState<{ imgs: string[]; idx: number } | null>(null);
  const [detail, setDetail] = useState<Item | null>(null);
  const [dIdx, setDIdx] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [view, setViewRaw] = useState<'shop' | 'cart' | 'checkout' | 'about'>(
    () => (typeof location !== 'undefined' && location.hash === '#checkout' ? 'checkout'
      : typeof location !== 'undefined' && location.hash === '#cart' ? 'cart'
      : typeof location !== 'undefined' && location.hash === '#about' ? 'about' : 'shop'));
  const setView = (v: 'shop' | 'cart' | 'checkout' | 'about') => {
    setViewRaw(v);
    setMenuOpen(false);
    setDetail(null);
    if (typeof history !== 'undefined') history.replaceState(null, '', v === 'shop' ? location.pathname : `#${v}`);
    window.scrollTo(0, 0);
  };
  const openDetail = (it: Item) => { setDIdx(0); setDetail(it); window.scrollTo(0, 0); };
  useEffect(() => {
    const f = () => setViewRaw(location.hash === '#checkout' ? 'checkout' : location.hash === '#cart' ? 'cart' : location.hash === '#about' ? 'about' : 'shop');
    window.addEventListener('hashchange', f);
    return () => window.removeEventListener('hashchange', f);
  }, []);

  useEffect(() => {
    call({ action: 'list', surface: 'store' }).then(({ ok, data }) => {
      setLoading(false);
      if (!ok) return setLoadErr(true);
      setOpen(Boolean(data.open));
      setItems((data.items || []).map((i: any) => ({ ...i, images: imagesOf(i.image) })));
    });
  }, []);

  const total = useMemo(() => cart.reduce((a, l) => a + l.item.price * l.qty, 0), [cart]);
  const required = useMemo(() => cart.reduce((a, l) => a + (l.item.price * l.qty * l.item.required_pct) / 100, 0), [cart]);
  const count = cart.reduce((a, l) => a + l.qty, 0);
  const chosenVariant = (it: Item) =>
    it.variants.find((v) => v.id === (pick[it.id] || (it.variants.length === 1 ? it.variants[0].id : '')));
  const qtyOf = (vid: string) => cart.find((l) => l.variantId === vid)?.qty || 0;
  const byCat = useMemo(() => {
    const g: Record<string, Item[]> = {};
    for (const it of items) { const c = catOf(it); (g[c] = g[c] || []).push(it); }
    return CATS.filter((c) => (g[c] || []).length > 0).map((c) => ({ cat: c, list: g[c] }));
  }, [items]);
  // Only the first row of product cards is on screen when the shop opens, so those images stay eager
  // and everything below them is lazy (native browser lazy loading).
  const cardOrder = useMemo(() => {
    const order: Record<string, number> = {};
    let i = 0;
    for (const g of byCat) for (const it of g.list) order[it.id] = i++;
    return order;
  }, [byCat]);
  const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  const change = (it: Item, v: Variant, d: number) =>
    setCart((c) => {
      const ex = c.find((l) => l.variantId === v.id);
      if (!ex) return d > 0 ? [...c, { variantId: v.id, item: it, variant: v, qty: 1 }] : c;
      const q = Math.min(10, ex.qty + d);
      return q <= 0 ? c.filter((l) => l.variantId !== v.id) : c.map((l) => (l.variantId === v.id ? { ...l, qty: q } : l));
    });

  const submit = async () => {
    setErr('');
    if (name.trim().length < 2) return setErr(t('eName'));
    const phoneCheck = validatePhone(phoneCountry, phone);
    if (!phoneCheck.ok) return setErr(t('ePhone'));
    if (!magmo3a) return setErr(t('eMag'));
    if (fare2.trim().length < 2) return setErr(t('eFare2'));
    if (FOLLOWUP_BY_TROOP[fare2] && !extra) return setErr(t('eExtra'));
    if (raht.trim().length < 2) return setErr(t('eRaht'));
    if (cart.length === 0) return setErr(t('eCart'));
    if (!pay) return setErr(t('ePay'));
    if (captchaEnabled && !tokenRef.current) return setErr(t('eCaptcha'));
    // Backend team field accepts 2..60 chars; "fare2 - raht" is capped by the input maxLengths.
    const team = `${fare2.trim()}${extra ? ` (${extra})` : ''} - ${raht.trim()}`.slice(0, 60);
    setBusy(true);
    const { ok, data } = await call({
      action: 'submit', name, phone: phoneCheck.value, ashira: magmo3a, team, website,
      payment: pay, captchaToken: tokenRef.current,
      items: cart.map((l) => ({ variant_id: l.variantId, quantity: l.qty })),
    });
    setBusy(false);
    if (ok && data.ok) { window.scrollTo(0, 0); setCart([]); return setDone({ ...data, pay }); }
    setErr(t(ERR_KEYS[data.error] || 'eGeneric'));
    tokenRef.current = '';
    setCapKey((k) => k + 1);
  };

  // Same proven copy logic as the /order page: select the VISIBLE readonly number and copy
  // that selection synchronously inside the tap (iOS Safari refuses copies from hidden
  // elements and drops activation across awaits). Clipboard API as fallback. On total
  // failure: no false "Copied", the number stays selected for the phone's own Copy menu.
  const copyInstapay = () => {
    const el = instaNumRef.current;
    let ok = false;
    if (el) {
      el.focus({ preventScroll: true });
      el.select();
      el.setSelectionRange(0, el.value.length);
      try { ok = document.execCommand('copy'); } catch (_) { /* try the Clipboard API */ }
    }
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      return;
    }
    try {
      navigator.clipboard?.writeText(INSTAPAY_NUMBER).then(
        () => { setCopied(true); setTimeout(() => setCopied(false), 2000); },
        () => { /* leave the number selected */ },
      );
    } catch (_) { /* leave the number selected */ }
  };

  const box = 'st-input';
  const waText = encodeURIComponent(done ? `${name} - ${done.order_number}` : '');

  const goHome = () => { setDone(null); setView('shop'); };

  const barVisible = !done && view === 'shop' && count > 0;

  return (
    <div dir={lang === 'ar' ? 'rtl' : 'ltr'} className={'st-root' + (barVisible ? ' st-hasbar' : '')}>
      <header className="st-header">
        <div className="st-menuwrap">
          <button type="button" className="st-menu" aria-label={t('menu')} onClick={() => setMenuOpen((o) => !o)}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>
          </button>
          {menuOpen && (
            <div className="st-menu-panel" role="menu">
              <button type="button" role="menuitem" onClick={() => setView('shop')}>{t('mHome')}</button>
              <button type="button" role="menuitem" onClick={() => setView('about')}>{t('mAbout')}</button>
              <button type="button" role="menuitem" onClick={() => setView('cart')}>{t('mCart')}</button>
              <button type="button" role="menuitem" className="st-menu-lang" onClick={() => { setLang(lang === 'en' ? 'ar' : 'en'); setMenuOpen(false); }}>{t('lang')}</button>
            </div>
          )}
        </div>
        <div className="st-headspacer" />
        <button type="button" className="st-brandbtn" onClick={goHome} aria-label={t('brand')}>
          <img src={logoUrl} alt="SPS" className="st-logo" />
          <span className="st-brand">{t('brand')}</span>
        </button>
        <button type="button" className="st-cartpill" aria-label={t('cartLabel')} onClick={() => setView('cart')}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 7h12l1.5 13.5a1 1 0 0 1-1 1.1h-13a1 1 0 0 1-1-1.1L6 7z"/><path d="M9 10V6a3 3 0 0 1 6 0v4"/></svg>
          <strong>{count}</strong>
        </button>
      </header>

      {done ? (
        <main className="st-main">
          <section className="st-card st-done">
            <h1 className="st-h1">{t('doneTitle')}</h1>
            <p className="st-orderno">{t('orderNo')}: <strong>{done.order_number}</strong></p>
            {done.pay === 'instapay' ? (
              <>
                <h2 className="st-h2">{t('next')}</h2>
                <ol className="st-steps">
                  <li>{t('i1', { a: `${done.required} ${t('egp')}` })}</li>
                  <li>{t('i2')}</li>
                  <li>{t('i3', { w: WHATSAPP })}</li>
                </ol>
                <label className="st-label">{t('instaNum')}</label>
                <div className="st-copyrow">
                  <input ref={instaNumRef} readOnly value={INSTAPAY_NUMBER} className="st-input st-instainput" />
                  <button type="button" className="st-btn st-btn-gold" onClick={copyInstapay}>
                    {copied ? t('instaCopied') : t('instaCopy')}
                  </button>
                </div>
                <p className="st-muted">{t('instaName')}: {INSTAPAY_NAME}</p>
                <p className="st-muted">{t('countsAfter')}</p>
              </>
            ) : (
              <>
                <h2 className="st-h2">{t('cashTitle')}</h2>
                <p>{t('cashDone', { n: done.order_number, w: WHATSAPP })}</p>
                <p className="st-muted">{t('countsAfterCash')}</p>
              </>
            )}
            <p className="st-pickup">{t('pickup')}</p>
            <a className="st-btn st-btn-green st-wa" href={`${WA_LINK}?text=${waText}`} target="_blank" rel="noreferrer">
              {t('wa')}
            </a>
            <p><button type="button" className="st-btn st-btn-outline" onClick={goHome}>{t('backHome')}</button></p>
          </section>
        </main>
      ) : (
        <>
          {view === 'about' && (
            <main className="st-main">
              <h1 className="st-h1 st-about-title">{t('aboutTitle')}</h1>
              <section className="st-card st-about-card">
                <p>{t('aboutP1')}</p>
                <p>{t('aboutP2')}</p>
                <p>{t('aboutP3')}</p>
                <p>{t('aboutP4')}</p>
              </section>
              <img src={teamUrl} alt={t('storeTeam')} className="st-team-img" width={640} height={307} loading="lazy" decoding="async" />
              <h2 className="st-h2 st-team-title">{t('storeTeam')}</h2>
              <p className="st-team-line" dir="rtl">{t('alwaysHere')}</p>
              <section className="st-help">
                <h2 className="st-help-title">{t('helpTitle')}</h2>
                <p className="st-help-text">{t('helpText')}</p>
                <a className="st-btn st-btn-green st-contact" href={WA_LINK} target="_blank" rel="noreferrer">{t('contactUs')}</a>
              </section>
            </main>
          )}

          {view === 'shop' && !detail && (
          <>
          <section className="st-hero">
            <img src={coverUrl} alt="SPS" className="st-hero-img" width={2048} height={1262} fetchPriority="high" decoding="async" />
            <div className="st-hero-overlay">
              <h1 className="st-hero-title">{t('heroBrand')}</h1>
              <p className="st-hero-sub">{t('tagline')}</p>
            </div>
          </section>
          {byCat.length > 1 && (
            <nav className="st-cats">
              {byCat.map((g) => (
                <button key={g.cat} type="button" className="st-catpill" onClick={() => scrollTo(`cat-${g.cat}`)}>
                  {t(CAT_KEY[g.cat])}
                </button>
              ))}
            </nav>
          )}
          </>
          )}

          <main className="st-main">
            {loading ? (
              <p className="st-muted">{t('loading')}</p>
            ) : loadErr ? (
              <p className="st-err">{t('loadErr')}</p>
            ) : !open ? (
              <p className="st-muted">{t('closed')}</p>
            ) : items.length === 0 ? (
              <p className="st-muted">{t('none')}</p>
            ) : (
              <>
                {view === 'shop' && detail && (() => {
                  const it = detail;
                  const dv = chosenVariant(it);
                  const dq = dv ? qtyOf(dv.id) : 0;
                  return (
                  <section className="st-detail">
                    <p><button type="button" className="st-link st-back" onClick={() => setDetail(null)}>{lang === 'ar' ? '→' : '←'} {t('back')}</button></p>
                    {it.images.length > 0 && (
                      <div className="st-detail-imgwrap">
                        <button type="button" className="st-detail-imgbtn" aria-label={t('enlarge')}
                          onClick={() => setPhotos({ imgs: it.images, idx: dIdx })}>
                          <img src={it.images[dIdx] || it.images[0]} alt={it.name} className="st-detail-img" width={800} height={600} fetchPriority="high" decoding="async" />
                        </button>
                        {it.images.length > 1 && (
                          <>
                            <button type="button" className="st-nav st-nav-prev" aria-label={t('prevPhoto')}
                              onClick={() => setDIdx((i) => (i - 1 + it.images.length) % it.images.length)}>&lsaquo;</button>
                            <button type="button" className="st-nav st-nav-next" aria-label={t('nextPhoto')}
                              onClick={() => setDIdx((i) => (i + 1) % it.images.length)}>&rsaquo;</button>
                            <span className="st-detail-count">{dIdx + 1} {t('photosOf')} {it.images.length}</span>
                          </>
                        )}
                      </div>
                    )}
                    <div className="st-detail-name">{it.name}</div>
                    <div className="st-item-price">
                      {it.price} {t('egp')}
                      {it.required_pct < 100 && <span className="st-badge">{t('payNow', { p: it.required_pct })}</span>}
                    </div>
                    {it.size_chart && (
                      <a className="st-link" href={it.size_chart} target="_blank" rel="noreferrer">{t('sizeChart')}</a>
                    )}
                    {it.description && <p className="st-detail-desc">{it.description}</p>}
                    {it.variants.length > 1 && (
                      <>
                        <div className="st-detail-sizes">{t('chooseSize')}</div>
                        <div className="st-chips">
                          {it.variants.map((vv) => (
                            <button key={vv.id} type="button"
                              className={'st-chip' + (dv?.id === vv.id ? ' st-chip-on' : '')}
                              onClick={() => setPick((p) => ({ ...p, [it.id]: vv.id }))}>
                              {vLabel(vv)}
                            </button>
                          ))}
                        </div>
                      </>
                    )}
                    {dv && dq === 0 && (
                      <button type="button" className="st-btn st-btn-green st-add st-detail-add" onClick={() => change(it, dv, 1)}>
                        {t('addCart')}
                      </button>
                    )}
                    {dv && dq > 0 && (
                      <div className="st-stepper st-detail-stepper">
                        <button type="button" onClick={() => change(it, dv, -1)}>−</button>
                        <span>{dq}</span>
                        <button type="button" onClick={() => change(it, dv, 1)}>+</button>
                      </div>
                    )}
                  </section>
                  );
                })()}

                {view === 'shop' && !detail && (
                <>
                {byCat.map((g) => (
                <section key={g.cat} id={`cat-${g.cat}`} className="st-catsec">
                <h2 className="st-h2 st-sect">{t(CAT_KEY[g.cat])}</h2>
                <div className="st-grid">
                  {g.list.map((it) => {
                    const v = chosenVariant(it);
                    const q = v ? qtyOf(v.id) : 0;
                    return (
                      <div key={it.id} className="st-card st-item">
                        {it.images.length > 0 && (
                          <button type="button" className="st-item-imgbtn" aria-label={it.name}
                            onClick={() => openDetail(it)}>
                            <img src={it.images[0]} alt={it.name} className="st-item-img" width={800} height={600}
                              loading={(cardOrder[it.id] ?? 99) < 4 ? 'eager' : 'lazy'} decoding="async" />
                            {it.images.length > 1 && <span className="st-item-photos">{it.images.length} {t('photos')}</span>}
                          </button>
                        )}
                        <div className="st-item-body">
                          <button type="button" className="st-item-name st-item-namebtn" onClick={() => openDetail(it)}>{it.name}</button>
                          <div className="st-item-price">
                            {it.price} {t('egp')}
                            {it.required_pct < 100 && <span className="st-badge">{t('payNow', { p: it.required_pct })}</span>}
                          </div>
                          {it.variants.length > 1 ? (
                            <button type="button" className="st-btn st-btn-outline st-add"
                              onClick={() => openDetail(it)}>
                              {t('viewOptions')}
                            </button>
                          ) : (
                            <>
                              {v && q === 0 && (
                                <button type="button" className="st-btn st-btn-green st-add" onClick={() => change(it, v, 1)}>
                                  {t('addCart')}
                                </button>
                              )}
                              {v && q > 0 && (
                                <div className="st-stepper st-item-stepper">
                                  <button type="button" onClick={() => change(it, v, -1)}>−</button>
                                  <span>{q}</span>
                                  <button type="button" onClick={() => change(it, v, 1)}>+</button>
                                </div>
                              )}
                            </>
                          )}
                          {it.size_chart && (
                            <a className="st-link" href={it.size_chart} target="_blank" rel="noreferrer">{t('sizeChart')}</a>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
                </section>
                ))}
                </>
                )}

                {view === 'cart' && (
                <>
                <h1 className="st-h1">{t('cartTitle')}</h1>
                <p><button type="button" className="st-link st-back" onClick={() => setView('shop')}>{lang === 'ar' ? '→' : '←'} {t('back')}</button></p>
                <section className="st-card">
                  {cart.length === 0 ? (
                    <>
                      <p className="st-muted">{t('empty')}</p>
                      <button type="button" className="st-btn st-btn-outline" onClick={() => setView('shop')}>{t('browse')}</button>
                    </>
                  ) : (
                    <>
                      {cart.map((l) => (
                        <div key={l.variantId} className="st-line">
                          {l.item.images.length > 0 && <img src={l.item.images[0]} alt="" className="st-line-img" width={46} height={46} loading="lazy" decoding="async" />}
                          <div className="st-line-name">
                            {l.item.name} <span className="st-muted">({vLabel(l.variant)})</span>
                          </div>
                          <div className="st-stepper">
                            <button type="button" onClick={() => change(l.item, l.variant, -1)}>−</button>
                            <span>{l.qty}</span>
                            <button type="button" onClick={() => change(l.item, l.variant, 1)}>+</button>
                          </div>
                          <div className="st-line-price">{l.item.price * l.qty} {t('egp')}</div>
                        </div>
                      ))}
                      <div className="st-total">
                        <span>{t('total')}</span>
                        <strong>{total} {t('egp')}</strong>
                      </div>
                      {required !== total && (
                        <div className="st-total st-total-pay">
                          <span>{t('toPay')}</span>
                          <strong>{required} {t('egp')}</strong>
                        </div>
                      )}
                    </>
                  )}
                </section>
                <p className="st-pickup">{t('pickup')}</p>
                {cart.length > 0 && (
                  <button type="button" className="st-btn st-btn-green st-send" onClick={() => setView('checkout')}>
                    {t('proceed')}
                  </button>
                )}
                </>
                )}

                {view === 'checkout' && (
                <>
                <h1 className="st-h1">{t('checkoutTitle')}</h1>
                <p><button type="button" className="st-link st-back" onClick={() => setView('cart')}>{lang === 'ar' ? '→' : '←'} {t('backCart')}</button></p>
                <h2 className="st-h2 st-sect">{t('yourDetails')}</h2>
                <section className="st-card st-form">
                  <label className="st-label">{t('name')}</label>
                  <input className={box} value={name} onChange={(e) => setName(e.target.value)} maxLength={80} />

                  <label className="st-label">{t('phone')}</label>
                  <PhoneField country={phoneCountry} national={phone}
                    onChange={(c, n) => { setPhoneCountry(c); setPhone(n); }}
                    selectClassName="st-input st-phonesel" inputClassName={box} />

                  <label className="st-label">{t('magmo3a')}</label>
                  <select className={box} value={magmo3a} onChange={(e) => { setMagmo3a(e.target.value); setFare2(''); setExtra(''); }}>
                    <option value="">{t('chooseMag')}</option>
                    <option value="3ashera 1">{t('mag1')}</option>
                    <option value="3ashera 2">{t('mag2')}</option>
                  </select>

                  <label className="st-label">{t('fare2')}</label>
                  <select className={box} value={fare2} onChange={(e) => { setFare2(e.target.value); setExtra(''); }} disabled={!magmo3a}>
                    <option value="">{magmo3a ? t('chooseFare2') : t('chooseMagFirst')}</option>
                    {(TROOPS_BY_MAG[magmo3a] || []).map((tr) => <option key={tr.v} value={tr.v}>{t(tr.k)}</option>)}
                  </select>

                  {FOLLOWUP_BY_TROOP[fare2] && (
                    <>
                      <label className="st-label">{t(FOLLOWUP_BY_TROOP[fare2].qk)}</label>
                      <select className={box} value={extra} onChange={(e) => setExtra(e.target.value)}>
                        <option value="">{t('chooseFare2')}</option>
                        {FOLLOWUP_BY_TROOP[fare2].opts.map((o) => <option key={o.v} value={o.v}>{t(o.k)}</option>)}
                      </select>
                    </>
                  )}

                  <label className="st-label">{t('raht')}</label>
                  <input className={box} value={raht} onChange={(e) => setRaht(e.target.value)} maxLength={24} />

                  <input tabIndex={-1} autoComplete="off" aria-hidden="true" value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                    style={{ position: 'absolute', left: '-9999px', width: 1, height: 1, opacity: 0 }} name="website" />

                  <label className="st-label">{t('howPay')}</label>
                  <div className="st-payrow">
                    <button type="button" className={'st-pay' + (pay === 'cash' ? ' st-pay-on' : '')} onClick={() => setPay('cash')}>
                      {t('cash')}
                    </button>
                    <button type="button" className={'st-pay' + (pay === 'instapay' ? ' st-pay-on' : '')} onClick={() => setPay('instapay')}>
                      {t('instapay')}
                    </button>
                  </div>
                </section>

                <h2 className="st-h2 st-sect">{t('review')}</h2>
                <section className="st-card">
                  <p>{count} {count === 1 ? t('items1') : t('itemsN')} — {t('total')}: <strong>{total} {t('egp')}</strong>
                    {required !== total && <> — {t('toPay')}: <strong>{required} {t('egp')}</strong></>}
                  </p>
                  {pay === 'instapay' && (
                    <div className="st-instabox">
                        <p>{t('instaText', { a: `${required} ${t('egp')}`, w: WHATSAPP })}</p>
                      <label className="st-label">{t('instaNum')}</label>
                      <div className="st-copyrow">
                        <input ref={instaNumRef} readOnly value={INSTAPAY_NUMBER} className="st-input st-instainput" />
                        <button type="button" className="st-btn st-btn-gold" onClick={copyInstapay}>
                          {copied ? t('instaCopied') : t('instaCopy')}
                        </button>
                      </div>
                      <p className="st-muted">{t('instaName')}: {INSTAPAY_NAME}</p>
                    </div>
                  )}
                  {pay === 'cash' && <p>{t('cashText', { w: WHATSAPP })}</p>}
                  <p className="st-pickup">{t('pickup')}</p>
                  <p className="st-muted">{t('note')}</p>
                  <Captcha onToken={(tok) => { tokenRef.current = tok; }} resetKey={capKey} />
                  {err && <p className="st-err">{err}</p>}
                  <button type="button" className="st-btn st-btn-green st-send" disabled={busy} onClick={submit}>
                    {busy ? t('sending') : t('send')}
                  </button>
                </section>
                </>
                )}
              </>
            )}
          </main>
        </>
      )}

      {photos && (
        <div className="st-modal" onClick={() => setPhotos(null)}>
          <div className="st-modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="st-modal-imgwrap">
              <img src={photos.imgs[photos.idx]} alt="" className="st-modal-img" decoding="async" />
              {photos.imgs.length > 1 && (
                <>
                  <button type="button" className="st-nav st-nav-prev" aria-label={t('prevPhoto')}
                    onClick={() => setPhotos((p) => p && { ...p, idx: (p.idx - 1 + p.imgs.length) % p.imgs.length })}>&lsaquo;</button>
                  <button type="button" className="st-nav st-nav-next" aria-label={t('nextPhoto')}
                    onClick={() => setPhotos((p) => p && { ...p, idx: (p.idx + 1) % p.imgs.length })}>&rsaquo;</button>
                </>
              )}
            </div>
            <div className="st-modal-bar">
              <button type="button" className="st-btn st-btn-green" onClick={() => setPhotos(null)}>{t('close')}</button>
            </div>
          </div>
        </div>
      )}

      {barVisible && (
        <button type="button" className="st-viewbar" onClick={() => setView('cart')}>
          <span>{t('viewCart')} ({count})</span>
          <strong>{total} {t('egp')}</strong>
        </button>
      )}

      <footer className="st-footer">
        <div className="st-social">
          <a href="https://www.facebook.com/share/1K5bm2kDd9/" target="_blank" rel="noreferrer" aria-label="Facebook" className="st-social-btn st-social-fb">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13.5 21v-7.8h2.62l.39-3.04H13.5V8.22c0-.88.24-1.48 1.5-1.48h1.6V4.04c-.28-.04-1.23-.12-2.34-.12-2.31 0-3.9 1.41-3.9 4v2.24H7.73v3.04h2.63V21h3.14z"/></svg>
          </a>
          <a href={WA_LINK} target="_blank" rel="noreferrer" aria-label="WhatsApp" className="st-social-btn st-social-wa">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413z"/></svg>
          </a>
          <a href="https://www.instagram.com/sps.scout/" target="_blank" rel="noreferrer" aria-label="Instagram" className="st-social-btn st-social-ig">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true"><rect x="3.2" y="3.2" width="17.6" height="17.6" rx="4.8"/><circle cx="12" cy="12" r="4.1"/><circle cx="17.3" cy="6.7" r="1.15" fill="currentColor" stroke="none"/></svg>
          </a>
        </div>
        <p className="st-footer-tag">{t('footerTag')}</p>
      </footer>
    </div>
  );
};

export default App;
