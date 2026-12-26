// AMITOA のHP（amitoa-website を clone したフォルダ）に、公開用ファイルとカードを入れる。何度動かしても同じ結果になる。
// 使い方: npm run build && node scripts/homepage.mjs <cloneしたフォルダ>   （送るのは、中を確かめてから手で git push）
import { cpSync, existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const site = process.argv[2];
if (!site || !existsSync(`${site}/index.html`) || !existsSync('dist/index.html')) throw new Error('dist か、HPのフォルダがない');
rmSync(`${site}/hack-island`, { recursive: true, force: true });
cpSync('dist', `${site}/hack-island`, { recursive: true });

const T = {
  en: ['A 3D adventure that wakes a sleeping island', 'A 3D game for junior high students. Open the locks on mysterious devices to make the island grow, and experience ideas from five school subjects without it ever feeling like study.', 'Design your own town and home, and visit friends by exchanging town cards. Free, with no ads, purchases or sign-up; all records stay on the device.'],
  zh: ['唤醒沉睡之岛的3D冒险', '面向初中生的3D游戏。解开神秘装置的锁，小岛就会成长。五门学科的思考方式，在不觉得是学习的情况下通过游戏体验。', '可以设计自己的小镇和房间，并通过交换小镇卡片拜访朋友。免费，无广告、无付费、无需注册，记录只保存在设备中。'],
  hi: ['सोते हुए द्वीप को जगाने वाला 3D रोमांच', 'मिडिल स्कूल के छात्रों के लिए 3D गेम। रहस्यमय यंत्रों के ताले खोलें और द्वीप को बढ़ते देखें; पाँच विषयों के विचार बिना पढ़ाई महसूस हुए खेल में अनुभव करें।', 'अपना शहर और घर सजाएँ, और टाउन कार्ड बदलकर दोस्तों से मिलने जाएँ। मुफ़्त, बिना विज्ञापन, खरीदारी या पंजीकरण के; रिकॉर्ड केवल डिवाइस में रहते हैं।'],
  es: ['Una aventura 3D para despertar una isla dormida', 'Un juego 3D para estudiantes de secundaria. Abre las cerraduras de misteriosos mecanismos, haz crecer la isla y vive ideas de cinco asignaturas sin sentir que estás estudiando.', 'Diseña tu pueblo y tu casa, y visita a tus amigos intercambiando tarjetas. Gratis, sin anuncios, compras ni registro; los datos se guardan solo en el dispositivo.'],
  ar: ['مغامرة ثلاثية الأبعاد لإيقاظ جزيرة نائمة', 'لعبة ثلاثية الأبعاد لطلاب المرحلة المتوسطة. افتح أقفال الأجهزة الغامضة لتنمو الجزيرة، وعِش أفكارًا من خمس مواد دراسية دون أن تشعر أنك تدرس.', 'صمّم بلدتك ومنزلك، وزُر أصدقاءك بتبادل بطاقات البلدات. مجانية، بلا إعلانات أو مشتريات أو تسجيل، وتبقى السجلات على الجهاز فقط.'],
  fr: ['Une aventure 3D pour réveiller une île endormie', 'Un jeu 3D pour les collégiens. Ouvrez les verrous de mystérieux mécanismes, faites grandir l’île et découvrez des idées de cinq matières sans avoir l’impression d’étudier.', 'Créez votre ville et votre maison, et rendez visite à vos amis en échangeant des cartes. Gratuit, sans publicité, achat ni inscription ; les données restent sur l’appareil.'],
  bn: ['ঘুমন্ত দ্বীপকে জাগানোর 3D অভিযান', 'মাধ্যমিক স্তরের শিক্ষার্থীদের জন্য 3D গেম। রহস্যময় যন্ত্রের তালা খুলে দ্বীপকে বড় করুন, আর পড়াশোনা মনে না হয়েই পাঁচটি বিষয়ের ধারণা খেলার মধ্যে অনুভব করুন।', 'নিজের শহর ও বাড়ি সাজান, আর টাউন কার্ড বিনিময় করে বন্ধুদের কাছে বেড়াতে যান। বিনামূল্যে, বিজ্ঞাপন, কেনাকাটা বা নিবন্ধন ছাড়া; রেকর্ড শুধু ডিভাইসেই থাকে।'],
  pt: ['Uma aventura 3D para despertar uma ilha adormecida', 'Um jogo 3D para alunos do ensino fundamental II. Abra as trancas de mecanismos misteriosos, faça a ilha crescer e viva ideias de cinco matérias sem sentir que está estudando.', 'Crie sua cidade e sua casa e visite amigos trocando cartões. Grátis, sem anúncios, compras ou cadastro; os registros ficam só no aparelho.'],
  ru: ['3D-приключение, которое разбудит спящий остров', '3D-игра для учеников средней школы. Открывайте замки загадочных механизмов, развивайте остров и знакомьтесь с идеями пяти предметов, не чувствуя, что учитесь.', 'Создайте свой город и дом и ходите в гости к друзьям, обмениваясь карточками. Бесплатно, без рекламы, покупок и регистрации; данные хранятся только на устройстве.'],
  id: ['Petualangan 3D membangunkan pulau yang tertidur', 'Gim 3D untuk siswa SMP. Buka kunci perangkat misterius untuk menumbuhkan pulau, dan rasakan gagasan dari lima mata pelajaran tanpa terasa sedang belajar.', 'Rancang kota dan rumahmu sendiri, lalu kunjungi teman dengan bertukar kartu kota. Gratis, tanpa iklan, pembelian, atau pendaftaran; catatan hanya disimpan di perangkat.'],
};
const ORDER = ['en', 'zh', 'hi', 'es', 'ar', 'fr', 'bn', 'pt', 'ru', 'id'];
let h = readFileSync(`${site}/index.html`, 'utf8');
if (!h.includes('./hack-island/')) {
  const card = `<article class="proj reveal">
  <div class="proj-visual" style="background:linear-gradient(#0f1c3055,#0f1c3088),#263c49 url(./hack-island/card.jpg) center/cover">
    <div class="proj-name"><strong>FUTURE<br>HACK<br>ISLAND</strong></div>
  </div>
  <div class="proj-body">
    <span class="proj-tag kt" data-i18n="kt_tag">自社プロダクト（ベータ版）</span>
    <h3><span class="en">FUTURE HACK ISLAND</span><span data-i18n="fh_h">眠っている島を起こす、3Dアドベンチャー</span></h3>
    <p data-i18n="fh_p1">中学生向けの3Dゲームです。不思議な仕掛けのロックを開けるたびに、島が育っていきます。5教科の考え方を、勉強と感じさせずに遊びの中で体験できます。</p>
    <p data-i18n="fh_p2">自分だけの町や家をデザインし、「町のカード」を交換して友達の町へ遊びに行けます。無料で、広告・課金・登録はなく、記録は端末の中だけに保存されます。</p>
    <a class="proj-link kt" href="./hack-island/" target="_blank" rel="noopener" data-i18n="kt_play">今すぐプレイ →</a><a class="proj-link sub" href="./hack-island/#about" target="_blank" rel="noopener" data-i18n="kt_about">おうちの方・先生へ</a>
  </div>
</article>
`;
  const at = h.indexOf('</article>', h.indexOf('href="./kotowari/"')) + '</article>\n'.length;
  h = h.slice(0, at) + card + h.slice(at);
  let i = 0;
  h = h.replace(/^ {2}kt_tag: ".*",$/gm, (line) => {
    const t = T[ORDER[i++]];
    return `${line}\n  fh_h: ${JSON.stringify(t[0])},\n  fh_p1: ${JSON.stringify(t[1])},\n  fh_p2: ${JSON.stringify(t[2])},`;
  });
  if (i !== ORDER.length) throw new Error(`言語の数が合わない: ${i}`);
  writeFileSync(`${site}/index.html`, h);
}
console.log('入れた。中を確かめてから、HPのフォルダで commit と push をする');
