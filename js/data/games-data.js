// MasaOyun — 11 Oyunluk Zengin Türkçe Kafe Kataloğu, Desteler ve Detaylı Rehberler

export const GAMES_CATALOG = [
  {
    id: 'pisti',
    name: 'Pişti',
    shortDesc: 'Gerçek 52’lik iskambil destesiyle 2 kişilik veya 4 kişilik eşli Pişti! İstersen Blöf modu da açık.',
    players: '2 veya 4 Kişi',
    minPlayers: 2,
    maxPlayers: 4,
    duration: '10–20 dk',
    mode: 'Sadece Çoklu Telefon',
    color: 'sage',
    cta: 'Masaya Otur',
  },
  {
    id: 'tabu',
    name: 'Tabu Masası',
    shortDesc: 'Yasaklı 5 kelimeyi kullanmadan takımına en çok kelimeyi anlat!',
    players: '4–10 Kişi',
    minPlayers: 4,
    maxPlayers: 10,
    duration: '10–20 dk',
    mode: 'Tek Telefon · Takımlı',
    color: 'coral',
    cta: 'Tabu Başlat',
  },
  {
    id: 'imposter',
    name: 'İmposter Kim?',
    shortDesc: 'Herkes gizli mekanı biliyor ama aranızdaki casus bilmiyor. Tek veya çoklu telefondan oyna!',
    players: '3–10 Kişi',
    minPlayers: 3,
    maxPlayers: 10,
    duration: '5–15 dk',
    mode: 'Çoklu veya Tek Telefon',
    color: 'cobalt',
    cta: 'Casusu Bul',
  },
  {
    id: 'dortlu',
    name: 'Dörtlü Sıra',
    shortDesc: 'Taşlarını sırayla bırak, yatay-dikey veya çapraz 4’lü sırayı ilk sen tamamla!',
    players: '2 Kişi',
    minPlayers: 2,
    maxPlayers: 2,
    duration: '3–8 dk',
    mode: 'Çoklu veya Tek Telefon',
    color: 'coral',
    cta: 'Düelloya Başla',
  },
  {
    id: 'trivia',
    name: 'Kafe Trivia',
    shortDesc: 'Sinema, müzik, genel kültür ve sporda masanın en bilgini kim? Canlı yarış!',
    players: '2–10 Kişi',
    minPlayers: 2,
    maxPlayers: 10,
    duration: '5–12 dk',
    mode: 'Çoklu veya Tek Telefon',
    color: 'cobalt',
    cta: 'Yarışmayı Aç',
  },
  {
    id: 'bes-saniye',
    name: '5 Saniye Kuralı',
    shortDesc: '5 saniye içinde 3 örnek sayabilir misin? Panik ve kahkaha garantili masa oyunu!',
    players: '2–10 Kişi',
    minPlayers: 2,
    maxPlayers: 10,
    duration: '5–15 dk',
    mode: 'Tek Telefon · Sırayla',
    color: 'honey',
    cta: 'Süreyi Başlat',
  },
  {
    id: 'ben-kimim',
    name: 'Ben Kimim?',
    shortDesc: 'Telefonu alnına tut, ekrandaki kelimeyi arkadaşların tarif etsin, süren bitmeden bil!',
    players: '2–10 Kişi',
    minPlayers: 2,
    maxPlayers: 10,
    duration: '5–15 dk',
    mode: 'Tek Telefon · Grup',
    color: 'sage',
    cta: 'Alnına Tut',
  },
  {
    id: 'ciz-bil',
    name: 'Çiz ve Bil',
    shortDesc: 'Sırayla çizin, diğer herkes kendi telefonundan canlı izleyip sohbete tahminini yazsın!',
    players: '2–10 Kişi',
    minPlayers: 2,
    maxPlayers: 10,
    duration: '10–20 dk',
    mode: 'Sadece Çoklu Telefon',
    color: 'coral',
    cta: 'Odaya Gir',
  },
  {
    id: 'vampir',
    name: 'Vampir Köylü',
    shortDesc: 'Telefon otomatik moderatör olur; gece-gündüz akışını yönetir, kimse oyundan dışlanmaz!',
    players: '5–10 Kişi',
    minPlayers: 5,
    maxPlayers: 10,
    duration: '15–25 dk',
    mode: 'Tek Telefon · Moderatörlü',
    color: 'berry',
    cta: 'Köyü Kur',
  },
  {
    id: 'hafiza',
    name: 'Hafıza Düellosu',
    shortDesc: 'Sırayla kartları çevir, eşini bulduğunda bir tur daha oyna. En çok çifti toplayan kazanır!',
    players: '2–4 Kişi',
    minPlayers: 2,
    maxPlayers: 4,
    duration: '5–10 dk',
    mode: 'Tek Telefon · 2–4 Kişi',
    color: 'sage',
    cta: 'Kartları Diz',
  },
  {
    id: 'kelime',
    name: 'Son Harf Zinciri',
    shortDesc: 'Süre dolmadan ekrandaki harfle başlayan kelimeyi söyle, telefonu sıradakine uzat!',
    players: '2–10 Kişi',
    minPlayers: 2,
    maxPlayers: 10,
    duration: '5–10 dk',
    mode: 'Tek Telefon · Hızlı',
    color: 'sage',
    cta: 'Zinciri Başlat',
  },
  {
    id: 'sohbet',
    name: 'Masa Kartları',
    shortDesc: 'Filtresiz itiraflar, acımasız "Bu masada kim?" oylamaları ve cesur gece soruları.',
    players: '2–10 Kişi',
    minPlayers: 2,
    maxPlayers: 10,
    duration: 'Sınırsız',
    mode: 'Tek Telefon · Yetişkin',
    color: 'honey',
    cta: 'Kart Çek',
  },
];

// ============================================================================
// Kapsamlı, Yeni Başlayan Dostu "Nasıl Oynanır? & Kurallar" Rehberleri
// ============================================================================
export const GAME_GUIDES = {
  pisti: {
    goal: 'Gerçek 52’lik iskambil destesiyle ortadaki kartları toplayıp Pişti yaparak seçilen hedef puana (varsayılan 151) ilk ulaşan oyuncu veya eş olmak.',
    steps: [
      'Bu oyun sadece Çoklu Telefon Masa Odası’ndan tam 2 kişi (1v1) veya tam 4 kişi (2v2 Eşli) ile oynanır.',
      'Oda kurucusu hedef puanı (51, 101 veya varsayılan 151) ve Blöf seçeneğinin açık/kapalı olmasını ayarlar.',
      'Her elin başında yere 3 kapalı + 1 açık kart, herkese ise sadece kendi telefonunda görebileceği 4’er kart dağıtılır.',
      'Sırası gelen oyuncu elinden bir kart atar. Yerdeki üst kartla aynı sayıyı veya Joker (J) atarsan ortadaki tüm kartları toplarsın.',
      'Yerde sadece 1 kart varken aynı sayıyı atarsan Pişti (+10), Joker üstüne Joker atarsan Joker ile Pişti (+20) yaparsın!',
      'Blöf modu açıksa, yerde tek kart varken istediğin bir kartı kapalı koyabilirsin; sıradaki rakibin ister inanır ister kartı açıp blöfünü yakalamaya çalışır!',
    ],
    rules: [
      'Pişti: +10 puan · Joker ile Pişti: +20 puan.',
      'Blöf yakalanırsa açan taraf +20 puan alır; gerçek Pişti’ye itiraz edilirse atan taraf iki katı (+20 / +40) puan kazanır.',
      'As (A): +1 · Joker (J): +1 · Sinek 2 (2♣): +2 · Karo 10 (10♦): +3 · Kart Fazlası (26’dan fazla kart): +3 puan.',
      'Deste bittiğinde yerde kalan son kartlar o elde en son kart toplayan tarafa gider.',
    ],
    tip: 'Elindeki Joker’i (J) yerde çok kart biriktiğinde veya Sinek 2 / Karo 10 çıktığında kullanmak büyük fark yaratır!',
  },
  tabu: {
    goal: 'Kartın en üstündeki ana kelimeyi, alttaki 5 yasaklı kelimeyi hiç kullanmadan kendi takım arkadaşlarına anlatıp süre bitmeden en çok puanı toplamak.',
    steps: [
      'Masadaki arkadaşlar 2 eşit takıma ayrılır ve ayarlarda takım isimleri yazılır.',
      'Tur süresi (30, 45, 60, 90 veya 120 saniye), pas hakkı (0–5) ve hedef puan seçilir.',
      'Anlatıcı telefonu eline alır; rakip takımdan bir kişi yanına oturup yasaklı kelimeleri kontrol eder.',
      'Süre başlayınca anlatıcı ana kelimeyi ipuçlarıyla tarif eder. Takım doğru bilirse "Doğru (+1)" butonuna basılır.',
      'Anlatıcı yasaklı kelimelerden birini, ana kelimenin kökünü veya el-kol işaretini kullanırsa rakip kontrolcü "Tabu" butonuna basar.',
      'Zor gelen kelimede pas hakkı bitene kadar "Pas" kullanılabilir. Süre bitince sıra diğer takıma geçer.',
    ],
    rules: [
      'Her doğru tahmin +1 puan kazandırır.',
      'Tabu yapıldığında seçilen ayara göre -1 puan düşülür (veya cezasız modda 0 sayılır).',
      'Yasaklı kelimelerin ek almış halleri, İngilizce karşılıkları ve ses taklitleri yasaktır.',
      'Belirlenen hedef puana ilk ulaşan takım oyunu kazanır.',
    ],
    tip: 'Kafe masasında sesinizi çok yükseltmeden hızlı, net ve günlük hayattan örnekler vererek anlatmak en çok puanı getirir.',
  },
  imposter: {
    goal: 'Masadaki herkes aynı gizli mekanı bilirken aranızdaki 1 veya 2 casus (İmposter) mekanı bilmez. Masadakiler casusu bulmaya, casus ise fark edilmeden mekanı tahmin etmeye çalışır.',
    steps: [
      'İsterseniz "Tek Telefon" (sırayla ekrana bakarak), isterseniz "Canlı Masa Odası" (herkes kendi telefonundan rolünü görerek) modunu seçin.',
      'Oyuncu sayısı (3–10), casus sayısı (1–2) ve tartışma süresini belirleyip rolleri dağıtın.',
      'Herkes kendi rolünü gizlice gördükten sonra tartışma süresi başlar.',
      'Oyuncular sırayla birbirine mekan hakkında dolaylı sorular sorar (Örn: "Buraya kışın mı daha çok gidilir?", "Yanına çanta alır mısın?").',
      'Çok açık sorular sormayın; yoksa casus mekanı hemen anlar! Çok belirsiz cevap veren kişi ise casus olabilir.',
      'Süre bitince (veya herkes hazır olunca) masada 3-2-1 deyip aynı anda casus olduğunu düşündüğünüz kişiyi parmağınızla gösterin, sonra "Casusu Açıkla" butonuna basın.',
    ],
    rules: [
      'Masadakiler en çok oyla gerçek casusu yakalarsa masa kazanır.',
      'Yakalanan casusa son bir şans verilebilir: gizli mekanı doğru tahmin ederse oyunu casus çalar!',
      'Yanlış kişi oylanırsa casus kazanır.',
    ],
    tip: 'Canlı Masa Odası modunda herkes kendi telefonundan bağlandığı için telefonu elden ele dolaştırmaya gerek kalmaz!',
  },
  dortlu: {
    goal: 'Kendi rengindeki taşları sütunlara bırakarak yatay, dikey veya çapraz olarak 4 taşını yan yana getiren ilk oyuncu olmak.',
    steps: [
      'İster tek telefondan karşılıklı, ister Masa Odası üzerinden 2 ayrı telefondan canlı olarak başlatın.',
      'Tahta boyutunu (Klasik 7×6 veya Hızlı 6×5) ve seri uzunluğunu (Tek Maç, 3’te Biten, 5’te Biten) seçin.',
      'Sırası gelen oyuncu taş bırakmak istediği sütuna dokunur; taş yerçekimiyle en alttaki boş göze düşer.',
      'Hem kendi 4’lü sıranı kurmaya çalış hem de rakibinin 3’lü tehditlerini blokla!',
    ],
    rules: [
      'Yatay, dikey veya çapraz 4 aynı renk taş yan yana geldiğinde tur hemen biter.',
      'Tüm gözler dolduğunda 4’lü yoksa tur berabere sayılır.',
      'Çoklu telefon modunda hamleniz saniyesinde rakibinizin ekranına düşer.',
    ],
    tip: 'Orta sütunu kontrol etmek hem yatay hem çapraz 4’lü şansınızı iki katına çıkarır.',
  },
  trivia: {
    goal: 'Farklı kategorilerden gelen bilgi sorularını süre bitmeden doğru cevaplayıp masadaki en yüksek puana ulaşmak.',
    steps: [
      'Kategori (Karışık, Sinema & Dizi, Genel Kültür, Müzik & Sanat, Spor & Tarih), soru sayısı ve soru süresini seçin.',
      'Tek Telefon modunda oyuncular sırayla veya ortaklaşa cevaplar; Canlı Masa Odası modunda ise herkes kendi telefonundan aynı anda şıkkını işaretler!',
      'Her sorunun sonunda doğru cevap ve masanın güncel puan tablosu görünür.',
    ],
    rules: [
      'Her doğru cevap +10 puan kazandırır.',
      'Süre dolmadan cevap verilmezse o sorudan 0 puan alınır.',
      'Tüm sorular bittiğinde en yüksek puana ulaşan oyuncu veya takım şampiyon olur.',
    ],
    tip: 'Canlı Masa Odası’nda arkadaşlarınızla aynı anda yarışmak kafede küçük bir bilgi yarışması atmosferi yaratır.',
  },
  'bes-saniye': {
    goal: 'Süre dolmadan ekranda anında açılan konuyla ilgili 3 farklı örnek sayarak puan kazanmak.',
    steps: [
      'Oyuncu isimlerini, süreyi (5, 7 veya 10 sn) ve hedef puanı belirleyin.',
      'Soru önceden görünmez; sıradaki oyuncu hazır olduğunda "Soruyu Aç ve Başlat" butonuna basılır.',
      'Soru ekrana geldiği anda süre başlar ve oyuncu süre bitmeden 3 geçerli örnek saymaya çalışır.',
      'Süre dolmadan sayarsa "Başardı" butonuna basılır; süre biterse otomatik bilemedi sayılır ve sıradaki oyuncuya geçilir.',
    ],
    rules: [
      'Aynı örneği iki kez saymak geçersizdir.',
      'Masadakiler cevapların geçerli olup olmadığına birlikte karar verir.',
      'Hedef puana ilk ulaşan oyuncu kazanır.',
    ],
    tip: 'Soru açıldığı anda süre başladığı için ilk aklına geleni hiç duraksamadan söyle.',
  },
  'ben-kimim': {
    goal: 'Telefonu alnında tutarken arkadaşlarının verdiği ipuçlarıyla ekranda yazan kelimeyi süre bitmeden tahmin etmek.',
    steps: [
      'Kategori (Ünlüler, Yemekler, Eşya & Mekan, Hayvanlar veya Hepsi) ve tur süresini (30–120 sn) seçin.',
      'Tahmin edecek kişi ekrana bakmadan telefonu alnına (veya göğsüne) masaya dönük şekilde tutar.',
      'Masadaki arkadaşları kelimenin kendisini söylemeden tarif eder (taklit, ipucu veya tek kelimelik çağrışım).',
      'Doğru bildiğinde ekranın sağ tarafına ("Bildim +1"), zorlandığında sol tarafına ("Pas") dokunarak yeni karta geçilir.',
    ],
    rules: [
      'Kelimenin kendisini veya hecelerini söylemek yasaktır.',
      'Süre bittiğinde kaç kelime bildiğiniz ve hangi kelimeleri geçtiğiniz özet ekranında görünür.',
    ],
    tip: 'Telefonu yatay ya da dikey tutarken başparmağınızı ekranın sağ ve sol kenarında hazır tutmak hız kazandırır.',
  },
  'ciz-bil': {
    goal: 'Çizer kendi telefonunda seçtiği gizli kelimeyi çizerken, diğer oyuncular kendi telefonlarından canlı izleyip sohbete doğru kelimeyi ilk yazarak en yüksek puanı toplamak.',
    steps: [
      'Bu oyun sadece Çoklu Telefon Masa Odası üzerinden 2–10 kişiyle oynanır. Bir kişi "Oda Kur" der; oyun modunu (Herkes Tek, 2 Takım veya 3 Takım), süreyi ve tur sayısını seçer.',
      'Diğer oyuncular aynı masanın linkinden "Masaya Katıl" deyip kendi adlarıyla odaya girer.',
      'Sırası gelen çizerin ekranına 2 gizli kelime gelir; çizer birini seçer ve çizime başlar (diğer oyuncuların ekranında hiçbir kelime görünmez).',
      'Çizer kalem, boya kovası, silgi ve 14 renkle çizerken diğer oyuncular sohbet kutusuna tahminlerini yazar.',
      'Alakasız tahminler ortak sohbete düşer; doğru kelimeye çok yaklaşan tahminler ise sadece yazan kişiye "Çok yakın, bir daha dene!" olarak gizlice gösterilir (kimse kopya çekemez!).',
      'Doğru kelimeyi ilk bilen en yüksek puanı (+10), sonraki bilenler sırayla (+8, +6, +5) alır; her doğru tahminde çizer de (+4) puan kazanır. Her tur sonunda güncel sıralama gösterilir.',
    ],
    rules: [
      'Çizim sırasında harf veya rakam yazmak yasaktır; sadece çizimle anlatılır.',
      'Doğru tahmin yapıldığında kelime sohbete açık yazılmaz, puan otomatik eklenir.',
      'Süre dolduğunda veya herkes bildiğinde tur biter ve sıralama ekranı açılır.',
    ],
    tip: 'Kapalı bir şekil çizip "🪣 Kova" aracına dokunursanız şeklin içini tek tıkla doldurabilirsiniz!',
  },
  vampir: {
    goal: 'Köylüler gündüz tartışarak aralarındaki vampirleri bulmaya çalışır; vampirler ise gece kimliklerini gizleyip köyü ele geçirmeye çalışır.',
    steps: [
      '5 ile 10 arasında oyuncu adı girin; vampir sayısını (1–2), Doktor ve Dedektif rollerinin oyunda olup olmayacağını seçin.',
      'Rol dağıtımında herkes sırayla telefonuna dokunup kendi gizli rolünü görür ve gizler.',
      'GECE: Herkes gözünü kapatır. Telefon sırayla Vampir’i, (varsa) Doktor’u ve Dedektif’i uyandırır; seçimlerini ekrandan yaparlar.',
      'GÜNDÜZ: Herkes gözünü açar. Gece kimin saldırıya uğradığı (veya Doktor tarafından kurtarıldığı) açıklanır.',
      'Masadakiler tartışır ve şüphelendikleri bir kişiyi oylamayla köyden eler. Oyun bir taraf kazanana kadar gece-gündüz devam eder!',
    ],
    rules: [
      'Vampirler tüm köylü sayısına eşitlendiğinde Vampirler kazanır.',
      'Tüm vampirler gündüz oylamasında elendiğinde Köylüler kazanır.',
      'Doktor her gece bir kişiyi (kendisi dahil) koruyabilir; Dedektif bir kişinin vampir olup olmadığını öğrenebilir.',
    ],
    tip: 'Telefon otomatik moderatör olduğu için aranızdan birinin oyun dışı kalmasına gerek yoktur; herkes oynayabilir!',
  },
  hafiza: {
    goal: 'Kapalı kartların altındaki eş sembolleri aklında tutup en çok çifti toplayan oyuncu olmak.',
    steps: [
      'Oyuncu sayısını (2–4), tahta boyutunu (4×3 Hızlı, 4×4 Klasik, 5×4 Zor) ve sembol temasını seçin.',
      'Sırası gelen oyuncu 2 kapalı karta dokunup açar.',
      'Kartlar eşleşirse oyuncu +1 puan kazanır ve bir hamle daha yapma hakkı elde eder!',
      'Eşleşmezse kartlar kapanır ve sıra sonraki oyuncuya geçer.',
    ],
    rules: [
      'Tüm çiftler bulunduğunda en çok çifte sahip oyuncu kazanır.',
      'Eşitlik durumunda dostluk kazanır (veya hemen rövanş!).',
    ],
    tip: 'Rakibinizin açtığı kartların yerini dikkatlice izleyin; sonraki turda tek hamlede seri yakalayabilirsiniz.',
  },
  kelime: {
    goal: 'Süre dolmadan ekranda görünen harfle başlayan geçerli bir Türkçe kelime söyleyip zinciri koparmadan sıradakine geçmek.',
    steps: [
      'Kategori (Serbest, Şehir & Ülke, Yemek & İçecek, İsim & Hayvan), tur süresi (5–20 sn) ve can sayısını seçin.',
      'Ekranda çıkan harfle başlayan kelimeyi yüksek sesle söyleyin (isterseniz yazın, isterseniz direkt "Söyledim!" butonuna basın).',
      'Yazdığınız kelimenin son harfi (veya hızlı modda yeni harf) sonraki oyuncunun harfi olur.',
      'Süre bitmeden kelime bulamayan oyuncu 1 can kaybeder; canlar bitince rekorunuz kaydedilir!',
    ],
    rules: [
      'Aynı turda daha önce söylenen kelime tekrar edilemez.',
      'Özel isimler sadece "İsim & Hayvan" veya "Şehir & Ülke" kategorisinde geçerlidir.',
    ],
    tip: '2 kişilik masalarda 7 saniye modu inanılmaz heyecanlı olur!',
  },
  sohbet: {
    goal: 'Kahve eşliğinde masadaki sohbeti ısıtmak, eğlenceli itiraflar duymak ve küçük masaya uygun görevlerle kahkaha atmak.',
    steps: [
      'Üstteki filtrelerden istediğiniz kart türünü seçin (Hepsi, Tatlı Sohbet, Kim Daha Çok?, Masa Görevi, Derin Sorular).',
      'Karta veya "Yeni Kart Çek" butonuna dokunup yüksek sesle okuyun.',
      '"Kim Daha Çok?" kartlarında 3-2-1 deyip herkes aynı anda masadan birini işaret eder!',
    ],
    rules: [
      'Kazanmak veya kaybetmek yok; amaç keyifli vakit geçirmek.',
      'Cevaplamak istemediğiniz bir soru gelirse çekinmeden yeni karta geçebilirsiniz.',
    ],
    tip: 'İlk kez tanışan veya uzun zamandır görüşmeyen arkadaş grupları için harika bir buz kırıcıdır.',
  },
};

// ============================================================================
// Oyun Desteleri
// ============================================================================
export const TABU_CARDS = [
  { cat: 'yemek', word: 'ÇAY', forbidden: ['Bardak', 'Dem', 'Sıcak', 'Rize', 'Şeker'] },
  { cat: 'yemek', word: 'MENEMEN', forbidden: ['Yumurta', 'Domates', 'Biber', 'Soğan', 'Kahvaltı'] },
  { cat: 'yemek', word: 'SİMİT', forbidden: ['Susam', 'Fırın', 'Yuvarlak', 'Çay', 'Sokak'] },
  { cat: 'yemek', word: 'DONDURMA', forbidden: ['Külah', 'Soğuk', 'Yaz', 'Maraş', 'Tatlı'] },
  { cat: 'yemek', word: 'PASTA', forbidden: ['Doğum Günü', 'Mum', 'Krema', 'Dilim', 'Tatlı'] },
  { cat: 'yemek', word: 'HAMBURGER', forbidden: ['Köfte', 'Ekmek', 'Patates', 'Fast Food', 'Ketçap'] },
  { cat: 'yemek', word: 'PİZZACI', forbidden: ['Hamur', 'Peynir', 'Dilim', 'Kurye', 'Fırın'] },
  { cat: 'yemek', word: 'KAHVE FALI', forbidden: ['Fincan', 'Telve', 'Gelecek', 'Kapatmak', 'Yorum'] },
  { cat: 'yemek', word: 'BAKLAVA', forbidden: ['Fıstık', 'Şerbet', 'Gaziantep', 'Bayram', 'Tatlı'] },
  { cat: 'yemek', word: 'MANTI', forbidden: ['Yoğurt', 'Kayseri', 'Hamur', 'Sarımsak', 'Kaşık'] },

  { cat: 'gunluk', word: 'METROBÜS', forbidden: ['Trafik', 'Kalabalık', 'İstanbul', 'Durak', 'Otobüs'] },
  { cat: 'gunluk', word: 'VAPUR', forbidden: ['Deniz', 'Martı', 'İstanbul', 'İskele', 'Gemi'] },
  { cat: 'gunluk', word: 'BERBER', forbidden: ['Saç', 'Tıraş', 'Makas', 'Sakal', 'Ayna'] },
  { cat: 'gunluk', word: 'ŞEMSİYE', forbidden: ['Yağmur', 'Islanmak', 'Açmak', 'Rüzgar', 'Güneş'] },
  { cat: 'gunluk', word: 'KULAKLIK', forbidden: ['Müzik', 'Ses', 'Dinlemek', 'Telefon', 'Kablo'] },
  { cat: 'gunluk', word: 'ÇALAR SAAT', forbidden: ['Sabah', 'Uyanmak', 'Zil', 'Uyku', 'Ertelemek'] },
  { cat: 'gunluk', word: 'BAVUL', forbidden: ['Tatil', 'Valiz', 'Kıyafet', 'Uçak', 'Yolculuk'] },
  { cat: 'gunluk', word: 'YASTIK', forbidden: ['Uyku', 'Yatak', 'Baş', 'Yumuşak', 'Gece'] },
  { cat: 'gunluk', word: 'GÖZLÜK', forbidden: ['Göz', 'Güneş', 'Cam', 'Bakmak', 'Çerçeve'] },
  { cat: 'gunluk', word: 'ASANSÖR', forbidden: ['Kat', 'Bina', 'Çıkmak', 'Düğme', 'İnmek'] },
  { cat: 'gunluk', word: 'AYNA', forbidden: ['Bakmak', 'Yansıma', 'Cam', 'Görmek', 'Yüz'] },
  { cat: 'gunluk', word: 'BİSİKLET', forbidden: ['Pedal', 'Tekerlek', 'Sürmek', 'İki', 'Zincir'] },

  { cat: 'kultur', word: 'TAVLA', forbidden: ['Zar', 'Pul', 'Mars', 'Kahve', 'Kapı'] },
  { cat: 'kultur', word: 'HALAY', forbidden: ['Düğün', 'Mendil', 'Omuz', 'Dans', 'Davul'] },
  { cat: 'kultur', word: 'PİKNİK', forbidden: ['Mangal', 'Orman', 'Çim', 'Sepet', 'Hafta Sonu'] },
  { cat: 'kultur', word: 'KÜTÜPHANE', forbidden: ['Kitap', 'Sessiz', 'Ders', 'Raf', 'Okumak'] },
  { cat: 'kultur', word: 'LUNAPARK', forbidden: ['Dönme Dolap', 'Çarpışan', 'Eğlence', 'Bilet', 'Oyuncak'] },
  { cat: 'kultur', word: 'HALI SAHA', forbidden: ['Futbol', 'Maç', 'Kale', 'Gol', 'Takım'] },
  { cat: 'kultur', word: 'KAMP', forbidden: ['Çadır', 'Ateş', 'Doğa', 'Orman', 'Uyku Tulumu'] },
  { cat: 'kultur', word: 'SİNEMA', forbidden: ['Film', 'Mısır', 'Perde', 'Bilet', 'Salon'] },
  { cat: 'kultur', word: 'KARTOPU', forbidden: ['Kış', 'Kar', 'Soğuk', 'Atmak', 'Eldiven'] },
  { cat: 'kultur', word: 'MİKROFON', forbidden: ['Ses', 'Şarkı', 'Konuşmak', 'Sahne', 'Karaoke'] },
  { cat: 'kultur', word: 'PUSULA', forbidden: ['Yön', 'Kuzey', 'Harita', 'İğne', 'Kaybolmak'] },
  { cat: 'kultur', word: 'KEDİ', forbidden: ['Miyav', 'Pati', 'Tüy', 'Süt', 'Köpek'] },
];

export const IMPOSTER_LOCATIONS = [
  { cat: 'sehir', place: 'Kafe', hint: 'Sıcak içecekler ve sohbet kokusu var.' },
  { cat: 'sehir', place: 'Düğün Salonu', hint: 'Müzik yüksek, herkes şık giyinmiş.' },
  { cat: 'sehir', place: 'Vapur', hint: 'Rüzgar esiyor, etrafta martılar var.' },
  { cat: 'eglence', place: 'Lunapark', hint: 'Işıklar, kahkahalar ve biraz adrenalin.' },
  { cat: 'sehir', place: 'Kütüphane', hint: 'Fısıltıyla konuşmak gerekiyor.' },
  { cat: 'sehir', place: 'Berber / Kuaför', hint: 'Aynalar ve makas sesleri.' },
  { cat: 'eglence', place: 'Halı Saha', hint: 'Akşam maçı, ter ve gol sevinci.' },
  { cat: 'eglence', place: 'Sinema Salonu', hint: 'Karanlık oda, çıtır atıştırmalıklar.' },
  { cat: 'seyahat', place: 'Havalimanı', hint: 'Anonslar, bavullar ve bekleme kapıları.' },
  { cat: 'seyahat', place: 'Kamp Alanı', hint: 'Yıldızlı gökyüzü ve çıtırdayan ateş.' },
  { cat: 'sehir', place: 'Semt Pazarı', hint: 'Taze meyveler ve neşeli satıcı sesleri.' },
  { cat: 'eglence', place: 'Müze', hint: 'Tarihi eserler, dokunmak yasak.' },
  { cat: 'seyahat', place: 'Plaj', hint: 'Kum, güneş ve dalga sesi.' },
  { cat: 'sehir', place: 'Hastane', hint: 'Beyaz önlükler ve sıra numaraları.' },
  { cat: 'sehir', place: 'Okul Kantini', hint: 'Teneffüste en kalabalık yer.' },
  { cat: 'eglence', place: 'Hamam', hint: 'Sıcak mermer ve buhar.' },
  { cat: 'seyahat', place: 'Tren Garı', hint: 'Raylar, düdük sesi ve uzun yolculuk.' },
  { cat: 'eglence', place: 'Spor Salonu', hint: 'Ağırlıklar, koşu bandı ve motivasyon.' },
  { cat: 'sehir', place: 'Pastane', hint: 'Taze kurabiye ve vanilya kokusu.' },
  { cat: 'eglence', place: 'Akvaryum', hint: 'Mavi ışık ve camın ardında balıklar.' },
];

export const KELIME_CATEGORIES = [
  { id: 'serbest', name: 'Serbest Türkçe Kelime', desc: 'Anlamlı herhangi bir Türkçe kelime söyle.' },
  { id: 'sehir', name: 'Şehir & Ülke', desc: 'Dünyadan şehir veya ülke adı söyle.' },
  { id: 'yemek', name: 'Yemek & İçecek', desc: 'Lezzetli bir yiyecek veya içecek adı söyle.' },
  { id: 'isim', name: 'İsim & Hayvan', desc: 'İnsan ismi ya da hayvan adı söyle.' },
];

export const SOHBET_CARDS = [
  // ACIMASIZ ("Bu masada kim...")
  { type: 'Acımasız', text: 'Bu masada en çok eski sevgilisinin profiline gizli hesaptan bakan kişi kim?' },
  { type: 'Acımasız', text: 'Bu masada sarhoşken yanlış kişiye mesaj atıp sabah "telefonu arkadaşım aldı" yalanını söyleyecek kişi kim?' },
  { type: 'Acımasız', text: 'Bu masada "benimle alakası yok" deyip aslında olayın tam göbeğinde olan en büyük yalancı kim?' },
  { type: 'Acımasız', text: 'Bu masada ilk buluşmada hesabı kitleyip bir daha ortadan kaybolmaya en yakın kişi kim?' },
  { type: 'Acımasız', text: 'Bu masada sevgilisi varken bile flört etmeyi "sadece kibarlık" diye savunacak kişi kim?' },
  { type: 'Acımasız', text: 'Bu masada bir gecelik macera yaşayıp ertesi gün adını bile hatırlamayacak kişi kim?' },
  { type: 'Acımasız', text: 'Bu masada telefon galerisi açılsa ortamın bir anda buz keseceği kişi kim?' },
  { type: 'Acımasız', text: 'Bu masada arkadaşının eski sevgilisine göz koyma potansiyeli en yüksek olan kişi kim?' },
  { type: 'Acımasız', text: 'Bu masada para için en tuhaf işi gözünü kırpmadan kabul edecek kişi kim?' },
  { type: 'Acımasız', text: 'Bu masada "asla yapmam" dediği her şeyi gizlice yapmış olan kişi kim?' },

  // İTİRAF
  { type: 'İtiraf', text: 'Hayatında söylediğin ve hâlâ kimsenin yakalamadığı en büyük yalan ne?' },
  { type: 'İtiraf', text: 'Bu masada oturan birinin arkasından söylediğin en sert şey neydi? Ya itiraf et ya pas geçip ceza çek.' },
  { type: 'İtiraf', text: 'Bugüne kadar yaptığın ve hatırlayınca hâlâ utançtan yerin dibine girdiğin en rezil olay ne?' },
  { type: 'İtiraf', text: 'En son kimin mesajını bilerek görüldüde bırakıp başka biriyle buluştun?' },
  { type: 'İtiraf', text: 'Aynı anda iki kişiyi idare ettiğin ya da birini yedekte tuttuğun oldu mu? Detay ver.' },
  { type: 'İtiraf', text: 'Bu masadakilerden birinin telefonunu 2 dakika karıştırma hakkın olsa kimin telefonunu seçerdin ve neye bakardın?' },
  { type: 'İtiraf', text: 'Bugüne kadar en çok pişman olduğun ama yine olsa yine yaparım dediğin şey ne?' },
  { type: 'İtiraf', text: 'Bir arkadaşının sırrını başka birine sattığın oldu mu? Kime, ne zaman?' },

  // CESARET
  { type: 'Cesaret', text: 'Telefonunda son arattığın 3 Google veya Instagram aramasını masaya yüksek sesle oku.' },
  { type: 'Cesaret', text: 'WhatsApp’ta en son konuştuğun 3. kişiye "Sana itiraf etmem gereken bir şey var..." yazıp gönder.' },
  { type: 'Cesaret', text: 'Sağındaki kişinin telefonundan rastgele bir fotoğraf seçip neden çekildiğini uydurmadan anlat.' },
  { type: 'Cesaret', text: 'Bu masadaki herkese tek tek en gıcık olduğu huyunu yüzüne karşı dürüstçe söyle.' },
  { type: 'Cesaret', text: 'Son 1 haftada attığın en utandırıcı veya en saçma mesajı masaya göster.' },
  { type: 'Cesaret', text: 'Instagram’da son beğendiğin 3 gönderiyi veya kaydettiğin son paylaşımı masaya aç.' },
  { type: 'Cesaret', text: 'Masadan birinin seçeceği birine "Bu gece çok kötüyüm, konuşabilir miyiz?" diye sesli mesaj at.' },
  { type: 'Cesaret', text: 'Bu masada kiminle asla tatile çıkmayacağını ve nedenini lafı dolandırmadan söyle.' },

  // 18+ GECE
  { type: '18+ Gece', text: 'Bu masada en gizli fantezilere sahip olduğunu düşündüğün kişi kim? Neden?' },
  { type: '18+ Gece', text: 'Bugüne kadar yaşadığın en tuhaf, en absürt ya da en beklenmedik flört / gece anısı neydi?' },
  { type: '18+ Gece', text: 'Bu masadaki biriyle tek gecelik bir kaçamak yapmak zorunda kalsan kimi seçerdin?' },
  { type: '18+ Gece', text: 'Bir ilişkide seni anında soğutan en tuhaf ya da en acımasız detay ne?' },
  { type: '18+ Gece', text: 'Hayatında en çok etkilendiğin ama asla açılamadığın ya da yasak olan kişi kimdi?' },
  { type: '18+ Gece', text: 'Gece 03.00’te "uyudun mu?" mesajı atsa hiç düşünmeden kalkıp gideceğin biri var mı?' },
  { type: '18+ Gece', text: 'Bu masada dışarıdan en masum görünüp aslında en tehlikeli olan kişi kim?' },
  { type: '18+ Gece', text: 'Yakalanma riski en yüksek olan yerde yaşadığın en cesur anı anlat.' },
  { type: '18+ Gece', text: 'Sadece tek bir gece için tüm kurallar ve sonuçlar silinse, yapacağın ilk şey ne olurdu?' },
  { type: '18+ Gece', text: 'Bu masada en çok kimin geçmişi açığa çıksa sabaha kadar konuşulur?' },
];

export const FIVE_SECOND_PROMPTS = [
  '3 tane sıcak içecek say!',
  '3 tane İstanbul semti say!',
  '3 tane Türk dizisi say!',
  '3 tane kahvaltılık yiyecek say!',
  '3 tane sarı renkli meyve veya sebze say!',
  '3 tane süper kahraman say!',
  '3 tane araba markası say!',
  '3 tane yaz meyvesi say!',
  '3 tane okul dersi say!',
  '3 tane spor dalı say!',
  '3 tane ünlü şarkıcı say!',
  '3 tane Avrupa ülkesi say!',
  '3 tane tatlı çeşidi say!',
  '3 tane mutfak eşyası say!',
  '3 tane çizgi film karakteri say!',
  '3 tane deniz canlısı say!',
  '3 tane kafede sipariş verilen şey say!',
  '3 tane kış kıyafeti say!',
  '3 tane müzik aleti say!',
  '3 tane masa oyunu say!',
  '3 tane "M" harfiyle başlayan şehir say!',
  '3 tane telefon markası say!',
  '3 tane piknikte yapılan aktivite say!',
  '3 tane korku filmi klişesi say!',
];

export const BEN_KIMIM_DECK = [
  { cat: 'unlu', word: 'Barış Manço' },
  { cat: 'unlu', word: 'Kemal Sunal' },
  { cat: 'unlu', word: 'Tarkan' },
  { cat: 'unlu', word: 'Harry Potter' },
  { cat: 'unlu', word: 'Örümcek Adam' },
  { cat: 'unlu', word: 'Nasreddin Hoca' },
  { cat: 'unlu', word: 'Sezen Aksu' },
  { cat: 'unlu', word: 'Albert Einstein' },
  { cat: 'yemek', word: 'İskender Kebap' },
  { cat: 'yemek', word: 'Türk Kahvesi' },
  { cat: 'yemek', word: 'Çiğ Köfte' },
  { cat: 'yemek', word: 'Künefe' },
  { cat: 'yemek', word: 'Lahmacun' },
  { cat: 'yemek', word: 'Waffle' },
  { cat: 'yemek', word: 'Tiramisu' },
  { cat: 'esya', word: 'Çaydanlık' },
  { cat: 'esya', word: 'Elektrikli Süpürge' },
  { cat: 'esya', word: 'Diş Fırçası' },
  { cat: 'esya', word: 'Ütü Masası' },
  { cat: 'esya', word: 'Güneş Gözlüğü' },
  { cat: 'esya', word: 'Sırt Çantası' },
  { cat: 'hayvan', word: 'Penguen' },
  { cat: 'hayvan', word: 'Zürafa' },
  { cat: 'hayvan', word: 'Ahtapot' },
  { cat: 'hayvan', word: 'Flamingo' },
  { cat: 'hayvan', word: 'Kirpi' },
  { cat: 'hayvan', word: 'Kanguru' },
];

export const DRAW_WORDS = [
  'Kardan Adam', 'Gökkuşağı', 'Kahve Fincanı', 'Uçurtma', 'Gitar',
  'Kelebek', 'Kamp Çadırı', 'Pizza Dilimi', 'Deniz Feneri', 'Bisiklet',
  'Dondurma Külahı', 'Sıcak Hava Balonu', 'Kedi', 'Güneş Gözlüğü', 'Şemsiye',
  'Doğum Günü Pastası', 'Vapur', 'Roket', 'Piyano', 'Kaktüs',
  'Saat Kulesi', 'Hamburger', 'Kral Tacı', 'Mıknatıs', 'Balıkçı Teknesi',
  'Teleskop', 'Kulaklık', 'Çay Bardağı', 'Lunapark Dönme Dolabı', 'Ahtapot',
];

export const TRIVIA_QUESTIONS = [
  // KOLAY
  { cat: 'genel', diff: 'kolay', q: 'Türkiye’nin başkenti hangi şehirdir?', opts: ['İstanbul', 'Ankara', 'İzmir', 'Bursa'], ans: 1 },
  { cat: 'genel', diff: 'kolay', q: 'Güneş sistemindeki en büyük gezegen hangisidir?', opts: ['Satürn', 'Mars', 'Jüpiter', 'Neptün'], ans: 2 },
  { cat: 'genel', diff: 'kolay', q: 'İnsan vücudundaki en büyük organ hangisidir?', opts: ['Karaciğer', 'Deri', 'Akciğer', 'Kalp'], ans: 1 },
  { cat: 'sinema', diff: 'kolay', q: 'Hababam Sınıfı filminde "İnek Şaban" karakterini kim canlandırmıştır?', opts: ['Şener Şen', 'Kemal Sunal', 'Halit Akçatepe', 'Tarık Akan'], ans: 1 },
  { cat: 'sinema', diff: 'kolay', q: 'Pixar’ın balonlarla uçan evi konu alan ünlü animasyon filmi hangisidir?', opts: ['Wall-E', 'Yukarı Bak (Up)', 'Coco', 'Ters Yüz'], ans: 1 },
  { cat: 'muzik', diff: 'kolay', q: '"Gülpembe" ve "Dönence" şarkıları hangi efsane sanatçıya aittir?', opts: ['Cem Karaca', 'Barış Manço', 'Erkin Koray', 'Zeki Müren'], ans: 1 },
  { cat: 'spor', diff: 'kolay', q: 'Futbolda bir maçın normal süresi kaç dakikadır?', opts: ['60', '80', '90', '100'], ans: 2 },
  { cat: 'spor', diff: 'kolay', q: 'İstanbul’un fethi hangi yılda gerçekleşmiştir?', opts: ['1071', '1299', '1453', '1517'], ans: 2 },

  // ORTA
  { cat: 'genel', diff: 'orta', q: 'Türkiye’nin yüzölçümü bakımından en büyük ili hangisidir?', opts: ['Ankara', 'Konya', 'Sivas', 'Erzurum'], ans: 1 },
  { cat: 'genel', diff: 'orta', q: 'Bir satranç tahtasında toplam kaç kare vardır?', opts: ['48', '56', '64', '72'], ans: 2 },
  { cat: 'genel', diff: 'orta', q: 'Kahve çekirdeği aslında bitkinin hangi kısmıdır?', opts: ['Kökü', 'Yaprağı', 'Meyvesinin çekirdeği', 'Gövdesi'], ans: 2 },
  { cat: 'sinema', diff: 'orta', q: 'Yüzüklerin Efendisi üçlemesinde yüzüğü yok etmek için gidilen yanardağın adı nedir?', opts: ['Hüküm Dağı', 'Sisli Dağlar', 'Olimpos', 'Karanlık Tepe'], ans: 0 },
  { cat: 'sinema', diff: 'orta', q: 'G.O.R.A. filminde Arif’in mesleği nedir?', opts: ['Halıcı & Turist Rehberi', 'Aşçı', 'Pilot', 'Doktor'], ans: 0 },
  { cat: 'muzik', diff: 'orta', q: 'Klasik bir gitarda standart olarak kaç tel bulunur?', opts: ['4', '5', '6', '8'], ans: 2 },
  { cat: 'muzik', diff: 'orta', q: 'Mona Lisa tablosu hangi müzede sergilenmektedir?', opts: ['British Museum', 'Louvre Müzesi', 'Prado Müzesi', 'Uffizi'], ans: 1 },
  { cat: 'muzik', diff: 'orta', q: '"Bohemian Rhapsody" şarkısı hangi gruba aittir?', opts: ['The Beatles', 'Pink Floyd', 'Queen', 'Coldplay'], ans: 2 },
  { cat: 'spor', diff: 'orta', q: 'Bir basketbol maçında sahada bir takımdan aynı anda kaç oyuncu bulunur?', opts: ['5', '6', '7', '11'], ans: 0 },
  { cat: 'spor', diff: 'orta', q: 'Olimpiyat bayrağında kaç adet iç içe geçmiş halka vardır?', opts: ['4', '5', '6', '7'], ans: 1 },

  // ZOR
  { cat: 'genel', diff: 'zor', q: 'Periyodik tabloda "Au" simgesi hangi elementi temsil eder?', opts: ['Gümüş', 'Altın', 'Bakır', 'Alüminyum'], ans: 1 },
  { cat: 'genel', diff: 'zor', q: 'Dünyada en fazla saat dilimine sahip ülke (denizaşırı topraklar dahil) hangisidir?', opts: ['Rusya', 'ABD', 'Fransa', 'Çin'], ans: 2 },
  { cat: 'genel', diff: 'zor', q: 'Osmanlı Devleti’nde ilk matbaa hangi padişah döneminde kurulmuştur?', opts: ['III. Ahmet', 'Kanuni Sultan Süleyman', 'II. Mahmut', 'Fatih Sultan Mehmet'], ans: 0 },
  { cat: 'sinema', diff: 'zor', q: 'En İyi Film Oscar’ını kazanan ilk İngilizce dışı film hangisidir?', opts: ['Roma', 'Parazit', 'Hayat Güzeldir', 'Amélie'], ans: 1 },
  { cat: 'muzik', diff: 'zor', q: 'Beethoven’ın 9. Senfonisi bestelendiğinde bestecinin durumu neydi?', opts: ['18 yaşındaydı', 'Tamamen işitme engelliydi', 'Viyana’da değildi', 'Piyanoyu bırakmıştı'], ans: 1 },
  { cat: 'spor', diff: 'zor', q: 'Modern Olimpiyat Oyunları ilk kez 1896 yılında hangi şehirde düzenlenmiştir?', opts: ['Paris', 'Londra', 'Atina', 'Roma'], ans: 2 },
  { cat: 'genel', diff: 'zor', q: 'Sesin en hızlı yayıldığı ortam aşağıdakilerden hangisidir?', opts: ['Hava', 'Su', 'Çelik (Katı)', 'Vakum'], ans: 2 },
];

export const WITTY_DRAW_TEAMS = [
  ['Bu Ne Şimdi?', 'Belli Oluyor İşte'],
  ['O Kedi Değil mi?', 'Ne Kedisi Vapur O'],
  ['Resimden 1 Alanlar', 'Elim Kaydı'],
  ['Harf Yazmak Yasaktı', 'Ok Çizdim Sadece'],
  ['Çöp Adam Bile Değil', 'Soyut Çalıştım'],
  ['Silgi Bozuk', 'Ben Çizsem Bilirdiniz'],
  ['İlk Çizgide Bildim', 'Atıp Tutturdun'],
  ['Ekran Küçük', 'Parmağım Kalın'],
];

export const WITTY_TABU_TEAMS = [
  ['O Sayılmaz', 'Ben Demedim'],
  ['Ağzımdan Kaçtı', 'Ekrana Bakmadım'],
  ['İngilizcesi Sayılır mı?', 'Hayır Sayılmaz'],
  ['El Kol Yoktu', 'Süre Bitmişti'],
  ['İlk Ben Bildim', 'Sen Anlatamadın'],
  ['Hesap Benden Değil', 'Çayı Soğuyanlar'],
  ['Pas Hakkım Vardı', 'Dilin Sürçtü'],
  ['İpucu Verme', 'Gözümle İşaret Ettim'],
];

let lastDrawPairIdx = -1;
let lastTabuPairIdx = -1;

export function pickNextDrawTeams() {
  let idx = Math.floor(Math.random() * WITTY_DRAW_TEAMS.length);
  if (idx === lastDrawPairIdx && WITTY_DRAW_TEAMS.length > 1) {
    idx = (idx + 1 + Math.floor(Math.random() * (WITTY_DRAW_TEAMS.length - 1))) % WITTY_DRAW_TEAMS.length;
  }
  lastDrawPairIdx = idx;
  return WITTY_DRAW_TEAMS[idx];
}

export function pickNextTabuTeams() {
  let idx = Math.floor(Math.random() * WITTY_TABU_TEAMS.length);
  if (idx === lastTabuPairIdx && WITTY_TABU_TEAMS.length > 1) {
    idx = (idx + 1 + Math.floor(Math.random() * (WITTY_TABU_TEAMS.length - 1))) % WITTY_TABU_TEAMS.length;
  }
  lastTabuPairIdx = idx;
  return WITTY_TABU_TEAMS[idx];
}

export const KIM_DAHA_COK_LIVE_PROMPTS = [
  'Bu masada en çok eski sevgilisinin profiline gizli hesaptan bakan kişi kim?',
  'Bu masada sarhoşken yanlış kişiye mesaj atıp sabah inkâr edecek kişi kim?',
  'Bu masada telefon galerisi açılsa ortamın bir anda buz keseceği kişi kim?',
  'Bu masada arkadaşının eski sevgilisine göz koyma potansiyeli en yüksek olan kişi kim?',
  'Bu masada "asla yapmam" dediği her şeyi gizlice yapmış olan kişi kim?',
  'Bu masada ilk buluşmada hesabı kitleyip bir daha ortadan kaybolacak kişi kim?',
  'Bu masada dışarıdan en masum görünüp aslında en tehlikeli olan kişi kim?',
  'Bu masada aynı anda iki kişiyi idare edebilecek en soğukkanlı kişi kim?',
  'Bu masada bir sırrı 24 saat bile tutamadan ilk satacak kişi kim?',
  'Bu masada gece 03.00’te "uyudun mu?" mesajına hiç düşünmeden koşacak kişi kim?',
  'Bu masada en çok kimin geçmişi açığa çıksa sabaha kadar konuşulur?',
  'Bu masada para için en tuhaf işi gözünü kırpmadan kabul edecek kişi kim?',
];

export const MEMORY_THEMES = {
  kafe: { name: 'Kafe & Lezzet', icons: ['☕', '🥐', '🍰', '🍵', '🍩', '🍓', '🧁', '🍪', '🍋', '🍯'] },
  doga: { name: 'Doğa & Huzur', icons: ['🌻', '🌿', '🦋', '🌙', '🌈', '🍀', '🐝', '🌊', '🍄', '🌸'] },
  oyun: { name: 'Oyun & Eğlence', icons: ['🎲', '🎯', '🎸', '🎨', '🧩', '🎬', '🏆', '🎈', '🎪', '🪁'] },
};

export function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
