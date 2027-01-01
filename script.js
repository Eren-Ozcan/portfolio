(function () {
  var root = document.documentElement;
  var toggle = document.getElementById("theme-toggle");
  var stored = localStorage.getItem("theme");
  var prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;

  var initial = stored || (prefersDark ? "dark" : "light");
  root.setAttribute("data-theme", initial);

  // Short synthesized blips for the controls. Every sound starts inside a click
  // handler, so the browser autoplay rules are never an issue.
  var SOUND_KEY = "sound-on";
  var storedSound = localStorage.getItem(SOUND_KEY);
  var soundOn = storedSound === null ? true : storedSound === "true";
  var audioCtx = null;
  function getAudioCtx() {
    var Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === "suspended") audioCtx.resume();
    return audioCtx;
  }
  // A short tone sweep with a soft attack/decay envelope so it reads as a
  // gentle blip instead of a click/pop.
  function playTone(from, to, opts) {
    var ctx = getAudioCtx();
    if (!ctx) return;
    opts = opts || {};
    var dur = opts.duration || 0.1;
    var now = ctx.currentTime;
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = opts.type || "sine";
    osc.frequency.setValueAtTime(from, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(to, 1), now + dur);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(opts.gain || 0.08, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }
  var SOUNDS = {
    soundOn: function () { playTone(520, 780, { duration: 0.12, type: "sine", gain: 0.09 }); },
    soundOff: function () { playTone(520, 280, { duration: 0.12, type: "sine", gain: 0.08 }); },
    themeLight: function () { playTone(420, 900, { duration: 0.15, type: "triangle", gain: 0.07 }); },
    themeDark: function () { playTone(900, 340, { duration: 0.16, type: "triangle", gain: 0.07 }); },
    click: function () { playTone(600, 520, { duration: 0.05, type: "square", gain: 0.05 }); }
  };

  var soundToggle = document.getElementById("sound-toggle");
  function syncSoundIcon() {
    if (soundToggle) soundToggle.classList.toggle("is-muted", !soundOn);
  }
  syncSoundIcon();
  if (soundToggle) {
    soundToggle.addEventListener("click", function () {
      soundOn = !soundOn;
      localStorage.setItem(SOUND_KEY, soundOn);
      syncSoundIcon();
      // Plays regardless of the resulting state: this click is the explicit
      // on/off gesture, so it always gets its own confirmation blip.
      if (soundOn) SOUNDS.soundOn(); else SOUNDS.soundOff();
    });
  }

  if (toggle) toggle.addEventListener("click", function () {
    var current = root.getAttribute("data-theme");
    var next = current === "dark" ? "light" : "dark";
    root.setAttribute("data-theme", next);
    localStorage.setItem("theme", next);
    if (soundOn) { if (next === "dark") SOUNDS.themeDark(); else SOUNDS.themeLight(); }
  });

  // The 404 page has no header or footer; the theme is all it needs.
  if (!document.querySelector(".topbar")) return;

  document.getElementById("year").textContent = new Date().getFullYear();

  // Topbar: transparent while the sky scene is behind it
  var topbar = document.querySelector(".topbar");
  function setTopbarHeight() {
    root.style.setProperty("--topbar-h", topbar.offsetHeight + "px");
  }
  setTopbarHeight();
  window.addEventListener("resize", setTopbarHeight);

  function onScroll() {
    topbar.classList.toggle("at-top", window.scrollY < 40);
  }
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  // Hero rainbow: dashed arcs on a canvas, centred on the avatar. The dashes
  // near the cursor turn to point at it. Visitors can change the look from the
  // small settings panel; choices stay in localStorage.
  var COLORS = ["#e5484d", "#f2913d", "#f5cf47", "#45b36b", "#3c8ce0", "#7a5bd0"];
  var DEFAULTS = { v: 6, dashes: 22, rows: 6, length: 72, width: 60, mixed: false, round: true, seed: 3 };
  var cfg = {};
  try { cfg = JSON.parse(localStorage.getItem("sky-config")) || {}; } catch (e) {}
  if (cfg.v !== DEFAULTS.v) cfg = Object.assign({}, DEFAULTS);

  var canvas = document.getElementById("rainbow-canvas");
  var ctx = canvas && canvas.getContext("2d");
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (ctx) {
    var sky = canvas.parentElement;
    var sticker = document.querySelector(".hero-sticker");
    var view = null;
    var pointer = { x: 0, y: 0, tx: 0, ty: 0, pull: 0, inside: false };

    var layout = function () {
      var box = canvas.getBoundingClientRect();
      var who = sticker.getBoundingClientRect();
      var dpr = window.devicePixelRatio || 1;
      canvas.width = Math.round(box.width * dpr);
      canvas.height = Math.round(box.height * dpr);
      view = {
        w: box.width,
        h: box.height,
        dpr: dpr,
        x: who.left + who.width / 2 - box.left,
        y: box.height - 40,
        r: who.height * 1.12
      };
    };

    var draw = function () {
      ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
      ctx.clearRect(0, 0, view.w, view.h);
      ctx.lineCap = cfg.round ? "round" : "butt";

      var thickness = view.r * (0.02 + 0.05 * cfg.width / 100);
      var step = thickness * 1.55;
      // Keep the top row inside the sky, whatever the settings are.
      var room = (view.y - view.r - thickness - 78) / Math.max(1, cfg.rows - 1);
      step = Math.min(step, Math.max(room, 4));
      thickness = Math.min(thickness, step * 0.8);
      ctx.lineWidth = thickness;

      for (var row = 0; row < cfg.rows; row++) {
        var radius = view.r + row * step;
        var slot = Math.PI / cfg.dashes;
        // Rounded caps add their own length, so leave room for them.
        var half = Math.max(radius * slot * cfg.length / 200 - (cfg.round ? thickness / 2 : 0), 0.5);
        for (var i = 0; i < cfg.dashes; i++) {
          var angle = Math.PI + slot * (i + (row % 2 ? 0.75 : 0.25));
          var x = view.x + radius * Math.cos(angle);
          var y = view.y + radius * Math.sin(angle);
          var turn = angle + Math.PI / 2;

          if (pointer.pull > 0.01) {
            var dx = pointer.x - x, dy = pointer.y - y;
            var near = Math.max(0, 1 - Math.sqrt(dx * dx + dy * dy) / 320);
            var diff = Math.atan2(dy, dx) - turn;
            // A dash looks the same both ways round: take the shorter turn.
            diff = Math.atan(Math.tan(diff));
            turn += diff * near * pointer.pull;
          }

          // Outermost row is red, as in a real rainbow.
          var color = cfg.mixed
            ? (row * 7 + i * 5 + cfg.seed * (i + 1) + ((i * i) % 7)) % COLORS.length
            : (cfg.rows - 1 - row) % COLORS.length;
          ctx.strokeStyle = COLORS[color];
          ctx.beginPath();
          ctx.moveTo(x - Math.cos(turn) * half, y - Math.sin(turn) * half);
          ctx.lineTo(x + Math.cos(turn) * half, y + Math.sin(turn) * half);
          ctx.stroke();
        }
      }
    };

    var refresh = function () { layout(); draw(); };
    refresh();
    window.addEventListener("resize", refresh);
    window.addEventListener("load", refresh);

    if (!reduceMotion) {
      var running = false;
      var tick = function () {
        pointer.x += (pointer.tx - pointer.x) * 0.15;
        pointer.y += (pointer.ty - pointer.y) * 0.15;
        pointer.pull += ((pointer.inside ? 1 : 0) - pointer.pull) * 0.06;
        draw();
        running = pointer.inside || pointer.pull > 0.01;
        if (running) requestAnimationFrame(tick);
      };
      sky.addEventListener("pointermove", function (e) {
        var box = canvas.getBoundingClientRect();
        pointer.tx = e.clientX - box.left;
        pointer.ty = e.clientY - box.top;
        if (!pointer.inside && pointer.pull < 0.01) { pointer.x = pointer.tx; pointer.y = pointer.ty; }
        pointer.inside = true;
        if (!running) { running = true; requestAnimationFrame(tick); }
      }, { passive: true });
      sky.addEventListener("pointerleave", function () { pointer.inside = false; });
    }

    // Settings panel
    var panel = document.getElementById("sky-config");
    var panelBtn = document.getElementById("sky-config-btn");
    var fields = panel.querySelectorAll("[data-cfg]");
    var syncPanel = function () {
      fields.forEach(function (f) {
        var value = cfg[f.getAttribute("data-cfg")];
        if (f.type === "checkbox") f.checked = value; else f.value = value;
      });
    };
    var apply = function () {
      localStorage.setItem("sky-config", JSON.stringify(cfg));
      draw();
    };
    syncPanel();
    fields.forEach(function (f) {
      f.addEventListener("input", function () {
        cfg[f.getAttribute("data-cfg")] = f.type === "checkbox" ? f.checked : Number(f.value);
        apply();
      });
      f.addEventListener("change", function () { if (soundOn) SOUNDS.click(); });
    });
    var setPanel = function (open) {
      panel.hidden = !open;
      panelBtn.setAttribute("aria-expanded", String(open));
    };
    panelBtn.addEventListener("click", function () { setPanel(panel.hidden); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !panel.hidden) { setPanel(false); panelBtn.focus(); }
    });
    document.getElementById("cfg-random").addEventListener("click", function () {
      var pick = function (min, max) { return min + Math.floor(Math.random() * (max - min + 1)); };
      cfg = {
        v: DEFAULTS.v, dashes: pick(10, 40), rows: pick(2, 8), length: pick(20, 95), width: pick(20, 100),
        mixed: Math.random() < 0.5, round: Math.random() < 0.5, seed: pick(1, 99)
      };
      syncPanel(); apply();
      if (soundOn) SOUNDS.click();
    });
    document.getElementById("cfg-reset").addEventListener("click", function () {
      cfg = Object.assign({}, DEFAULTS);
      syncPanel(); apply();
      if (soundOn) SOUNDS.click();
    });
  }

  // Language: TR/EN toggle. Elements tagged data-i18n / data-i18n-html /
  // data-i18n-aria-label / data-i18n-title / data-i18n-alt get swapped from this dictionary;
  // everything else (names, tech terms already in English, links) is left alone.
  var LANG_KEY = "site-lang";
  var TRANSLATIONS = {
    tr: {
      "nav.experience": "Deneyim",
      "nav.projects": "Projeler",
      "nav.writing": "Yazılar",
      "nav.education": "Eğitim",
      "nav.contact": "İletişim",
      "a11y.sound": "Sesi aç/kapat",
      "a11y.theme": "Tema değiştir",
      "cfg.open": "Gökkuşağını değiştir",
      "cfg.dashes": "Çizgi sayısı",
      "cfg.rows": "Sıra",
      "cfg.length": "Uzunluk",
      "cfg.width": "Kalınlık",
      "cfg.mixed": "Renkleri karıştır",
      "cfg.round": "Yuvarlak uçlar",
      "cfg.random": "Rastgele",
      "cfg.reset": "Sıfırla",
      "hero.title": "Merhaba, ben Eren Özcan.",
      "hero.role": "Junior Game Developer, Gameplay Programmer. Kocaeli, Türkiye.",
      "hero.bio": "Oyun yapıyorum. Google Play'de üç oyunum var: Reefy, Little Grand Hotel ve Çengel Bulmaca. Şu sıra Cosmic Rumble'ı yayına hazırlıyorum; küçük gezegenlerin üstünde geçen, sırayla oynanan bir nişancı oyunu. Öncesinde iki yıl Unreal Engine'le Meta Quest 2 uygulamaları geliştirdim.",
      "hero.tools": "Çoğunlukla Unity ve C#. Yerine göre Unreal Engine ve C++, Godot, TypeScript.",
      "hero.mail": "E-posta gönder",
      "hero.cv": "CV (PDF)",
      "exp.date1": "Nis 2023 – Nis 2025",
      "exp.desc1": "Unreal Engine'le Meta Quest 2 uygulamaları geliştirdim. El takibini ve kumanda etkileşimlerini yaptım, mide bulandırmasın diye kare hızını sabit tutmaya uğraştım.",
      "exp.date2": "Şub 2025 – Haz 2025",
      "exp.desc2": "Kurumsal uygulamaların ABAP kodunda hata ayıkladım, teknik dokümanlarını yazdım.",
      "exp.date3": "Ağu 2023 – Eyl 2023",
      "exp.desc3": "AWS ve Google Cloud'daki altyapıyla ilgilendim. Docker ve Kubernetes'le CI/CD hattı kurdum.",
      "exp.date4": "Ağu 2022 – Eyl 2022",
      "exp.desc4": "Üniversitenin iç yazılımlarında C# ve .NET Framework'le çalıştım; hata düzelttim, veritabanı bağlantılarını yaptım.",
      "proj.intro": "Oyunlarımı <a href=\"https://yilkgames.com/\" target=\"_blank\" rel=\"noopener\">Yilk Games</a> adıyla yayınlıyorum.",
      "proj.play": "Google Play",
      "proj.demo": "Tarayıcıda oyna",
      "proj.page": "Oyunun sayfası",
      "proj.repo": "GitHub",
      "proj.video": "Video",
      "proj.othersTitle": "Diğerleri",
      "proj.more": "Daha küçük denemeler ve okul projeleri <a href=\"https://github.com/Eren-Ozcan\" target=\"_blank\" rel=\"noopener\">GitHub profilimde</a>.",
      "proj.metaCosmic": "Unity, C#. Yayına hazırlanıyor.",
      "proj.desc1": "Patlattıkça delinen gezegenlerin üstünde, sırayla oynanan bir nişancı oyunu. Her gezegen kendi merkezine çekiyor, o yüzden mermiler kıvrılarak gidiyor; süper zıplayışla bir gezegenden ötekine de geçebiliyorsun. Pompalıdan kara deliğe on silah ve yetenek var.",
      "proj.alt1": "Cosmic Rumble: kraterlerle oyulmuş bir gezegen ve silah çubuğu",
      "proj.descReefy": "Balıkları besliyor, camı siliyor, yumurtadan yeni türler çıkarıyorsun. Yedi biyomda 25 akvaryum var ve sen yokken de kazanmaya devam ediyorlar.",
      "proj.altReefy": "Reefy: akvaryum, yumurta dükkânı ve tür koleksiyonu ekranları",
      "proj.descLGH": "Oteli kesitten görüyorsun. Oda kur, döşe, vardiyayı başlat, kazandığınla oteli büyüt.",
      "proj.altLGH": "Little Grand Hotel: otelin kesiti, oda dekorasyonu ve inşa ekranları",
      "proj.descCenge": "Gazetedeki çengel bulmacanın telefondaki hâli. 271 bulmaca var, bir de günün bulmacası. Bulmacaları yazdığım bir üretici kuruyor ve denetliyor.",
      "proj.altCenge": "Çengel Bulmaca: ana ekran, bulmaca ve kedi koleksiyonu",
      "proj.metaArrow": "TypeScript. Kapalı testte.",
      "proj.descArrow": "Ok yumağını doğru sırayla çöz, çevredeki blokları kır. 2000 seviyeyi yazdığım bir IDA* çözücü üretip denetliyor.",
      "proj.altArrow": "Arrow Crack: öğretici seviye, ok yumağı ve renk körü modu",
      "proj.metaNugget": "Unity, C#. Kapalı testte.",
      "proj.descNugget": "Derede altın arama oyunu. Ekip kurdukça tekne büyüyor, sonra yeni dereye geçiyorsun.",
      "proj.altNugget": "Nugget Creek: iki tekne seviyesi ve dere haritası",
      "proj.metaBuzz": "Unity, C#. Kapalı testte.",
      "proj.descBuzz": "Arılar nektar taşıdıkça solgun bahçe renkleniyor.",
      "proj.altBuzz": "Buzzfield: solgun bahçeden çiçek açmış bahçeye üç aşama",
      "proj.metaDomina": "Godot, C#. Geliştiriliyor.",
      "proj.descDomina": "Samuray dojosu yönetiyorsun. Dövüşler kendi kendine oynanıyor, verebildiğin tek emir geri çekilmek.",
      "proj.altDomina": "Domina: gece vakti dojo avlusu",
      "proj.metaBabel": "Unity, FishNet. Geliştiriliyor.",
      "proj.descBabel": "Sekiz kişiye kadar birlikte Babil Kulesi'ni dikiyorsunuz. Kule yükseldikçe birbirinizi anlamak zorlaşıyor.",
      "proj.altBabel": "Babel: yükselen kule ve çevresindeki şantiye",
      "proj.metaThinIce": "Unreal Engine 5, C++. Geliştiriliyor.",
      "proj.descThinIce": "Kutup gecesi, bir iglo, sönmemesi gereken bir soba ve buzda karanlık bir delik. Balık tutuyorsun.",
      "proj.altThinIce": "Thin Ice: iglonun içinde yanan soba, erken görünüm denemesi",
      "proj.metaGodsTear": "JavaScript.",
      "proj.descGodsTear": "Piknik örtüsünde kule savunması: oyuncak askerler ekmeği karıncalardan koruyor. Görüntülerin ve seslerin hepsi kodla üretiliyor.",
      "proj.altGodsTear": "God's Tear: açılış ekranı ve piknik örtüsünde savunma",
      "proj.metaQuizei": "TypeScript. Prototip.",
      "proj.descQuizei": "Kulağa uydurma gelen gerçek bilgilerle bir bilgi yarışması. Tahmin sorularında ne kadar yaklaştığına göre puan alıyorsun.",
      "proj.altQuizei": "Quizei: ana ekran, tahmin sorusu ve karşılaştırma sorusu",
      "proj.metaLightwake": "TypeScript, Web Audio. Prototip.",
      "proj.descLightwake": "Ekran karanlık. Dokunuyor, dönen yankıyı dinliyor, yolunu öyle buluyorsun. Kulaklık şart.",
      "proj.altLightwake": "Lightwake: başlangıç ekranı ve bölüm sonunda beliren yollar",
      "proj.metaPlumpet": "Python. Açık kaynak.",
      "proj.descPlumpet": "Claude Code'la konuşman uzadıkça tombullaşan bir masaüstü hayvanı. Resmî değil, hayran işi.",
      "proj.altPlumpet": "Plumpet: terminalin altında büyümüş masaüstü hayvanı",
      "writing.date1": "28 Temmuz 2026",
      "writing.title1": "Her gezegenin kendi yerçekimi",
      "writing.date4": "9 Ağustos 2026",
      "writing.title4": "Yapay zekâ güvenliği artık benim de derdim (İngilizce)",
      "writing.date6": "18 Ağustos 2026",
      "writing.title6": "Dört büyük tehdit: prompt injection, fazla yetki, jailbreak, tedarik zinciri (İngilizce)",
      "writing.next": "Sırada Quest 2 için VR etkileşimleri, Cosmic Rumble'ın tur sistemi ve MadMapper'da ilk 48 saatim var.",
      "post.back": "Yazılara dön",
      "post.gravity.meta": "28 Temmuz 2026, güncelleme 1 Ocak 2027",
      "post.gravity.intro": "Unity 2B sahneye tek bir yerçekimi vektörü veriyor, o da aşağıyı gösteriyor. Cosmic Rumble ise küçük yuvarlak gezegenlerin üstünde geçiyor: \"aşağı\" durduğun yere göre değişiyor, bir gezegenden attığın mermi ötekine düşebiliyor. Bu yüzden mermilerde Unity'nin yerçekimini kapatıp çekimi kendim yazdım.",
      "post.gravity.caption": "İki gezegenli harita.",
      "post.gravity.h2Loop": "Her gezegene bir döngü",
      "post.gravity.pLoop1": "Her gezegende bir <code>GravitySource</code> var; bir yarıçapı, bir de kuvveti. Her fizik adımında yarıçapının içindeki cisimleri topluyor ve hepsini merkezine doğru itiyor. Kısaltılmış hâli şöyle:",
      "post.gravity.pLoop2": "İki gezegenin alanı kesişiyorsa cismi ikisi birden çekiyor. Bunun için ayrıca bir şey yazmadım, kuvvetler zaten toplanıyor.",
      "post.gravity.h2Constant": "Çekim neden uzaklıkla azalmıyor",
      "post.gravity.pConstant": "Gerçekte yerçekimi uzaklığın karesiyle zayıflar. Oyunda bu, çekirdeğin yakınında aşırı bir çekim ve kestirmesi zor zıplayışlar demek. Ben yarıçapın içinde her yerde aynı kuvveti kullanıyorum. Kuvveti kütleyle çarpınca kütlenin etkisi kalkıyor; ağır cisim de hafif cisim de aynı eğriyi çiziyor.",
      "post.gravity.h2Trigger": "Şans eseri çalışan trigger",
      "post.gravity.pTrigger": "İlk sürüm <code>OnTriggerStay2D</code> kullanıyordu. Trigger, <code>Rigidbody2D</code>'si olmayan bir alt nesnedeydi ve Unity onun çağrılarını benim koduma hiç iletmiyordu. Yerçekimi yine de çalışıyordu, çünkü aynı nesnedeki başka bir collider trigger olarak işaretliydi. Onun yarıçapı da benim Inspector'da ayarladığımla uyuşmuyordu. Gezegen artık cisimleri kendisi arıyor.",
      "post.gravity.h2Sleep": "Havada uyuyan karakterler",
      "post.gravity.pSleep": "Unity yavaşlayan cisimleri uyutuyor. Boşuna uyandırmayayım diye ben de uyuyanları atlıyordum. Ama bu gezegenler patladıkça oyuluyor; karakter bir çukurun kenarında yere tam değmeden durabiliyor. Orada uyuyunca bir daha kuvvet almıyor ve havada asılı kalıyordu. Şimdi uyuyan bir cismi ancak gerçekten yere basıyorsa atlıyorum. İlk düzeltme mermileri kaçırmıştı, onlar on gün sonra düzeldi.",
      "post.gravity.h2Up": "Yukarısı neresi",
      "post.gravity.pUp": "Karakter yüzeye dik durmalı. Tek bir ışınla bakınca küçük deliklerin kenarında titriyor. Sol, orta ve sağdan üç ışın atıp buldukları yüzey yönünün ortalamasını alıyorum. Eğim 75 dereceyi geçerse ya da karakter havadaysa yüzeyi bırakıp gezegenin merkezine göre duruyor.",
      "post.gravity.h2Aim": "Nişan noktaları",
      "post.gravity.pAim": "Nişan alırken görünen noktalar aynı formülü adım adım hesaplıyor. Önizleme fizikten azıcık bile saparsa nişan almanın anlamı kalmıyor; birini değiştirince ötekini de değiştirmem gerekiyor.",
      "post.gravity.end": "Kodun tamamı <a href=\"https://github.com/Eren-Ozcan/CosmicRumble/blob/main/Assets/Scripts/Gravity/GravitySource.cs\" target=\"_blank\" rel=\"noopener\">GravitySource.cs</a> dosyasında.",
      "edu.date": "Eyl 2020 – Haz 2025",
      "edu.degree": "Bilgi Sistemleri Mühendisliği, lisans",
      "contact.text": "Bana <a href=\"mailto:erenozcaan@hotmail.com\">erenozcaan@hotmail.com</a> adresinden ya da <a href=\"https://linkedin.com/in/eren-ozcann\" target=\"_blank\" rel=\"noopener\">LinkedIn</a>'den yazabilirsin.",
      "meta.description": "Eren Özcan, Kocaeli'de oyun geliştiriyor. Reefy, Little Grand Hotel, Çengel Bulmaca ve Cosmic Rumble."
    },
    en: {
      "nav.experience": "Experience",
      "nav.projects": "Projects",
      "nav.writing": "Writing",
      "nav.education": "Education",
      "nav.contact": "Contact",
      "a11y.sound": "Toggle sound",
      "a11y.theme": "Toggle theme",
      "cfg.open": "Change the rainbow",
      "cfg.dashes": "Dashes",
      "cfg.rows": "Rows",
      "cfg.length": "Length",
      "cfg.width": "Width",
      "cfg.mixed": "Mix the colours",
      "cfg.round": "Round ends",
      "cfg.random": "Random",
      "cfg.reset": "Reset",
      "hero.title": "Hi, I'm Eren Özcan.",
      "hero.role": "Junior Game Developer, Gameplay Programmer. Kocaeli, Türkiye.",
      "hero.bio": "I make games. Three of them are on Google Play: Reefy, Little Grand Hotel and Çengel Bulmaca. Right now I'm getting Cosmic Rumble ready for release, a turn-based shooter fought on small planets. Before that I spent two years making Meta Quest 2 apps in Unreal Engine.",
      "hero.tools": "Mostly Unity and C#. Unreal Engine and C++, Godot or TypeScript when the game calls for it.",
      "hero.mail": "Email me",
      "hero.cv": "CV (PDF)",
      "exp.date1": "Apr 2023 – Apr 2025",
      "exp.desc1": "Made Meta Quest 2 apps in Unreal Engine. I built hand tracking and controller interactions, and worked on keeping the frame rate steady so nobody got motion sick.",
      "exp.date2": "Feb 2025 – Jun 2025",
      "exp.desc2": "Debugged ABAP code in enterprise applications and wrote the technical documentation for it.",
      "exp.date3": "Aug 2023 – Sep 2023",
      "exp.desc3": "Looked after infrastructure on AWS and Google Cloud. Set up a CI/CD pipeline with Docker and Kubernetes.",
      "exp.date4": "Aug 2022 – Sep 2022",
      "exp.desc4": "Worked on the university's internal software in C# and .NET Framework, fixing bugs and wiring up the database.",
      "proj.intro": "I publish my games as <a href=\"https://yilkgames.com/\" target=\"_blank\" rel=\"noopener\">Yilk Games</a>.",
      "proj.play": "Google Play",
      "proj.demo": "Play in browser",
      "proj.page": "Game page",
      "proj.repo": "GitHub",
      "proj.video": "Video",
      "proj.othersTitle": "Others",
      "proj.more": "Smaller experiments and school projects are on <a href=\"https://github.com/Eren-Ozcan\" target=\"_blank\" rel=\"noopener\">my GitHub profile</a>.",
      "proj.metaCosmic": "Unity, C#. Preparing for release.",
      "proj.desc1": "A turn-based shooter on planets you can blow holes in. Each planet pulls towards its own centre, so shots curve, and a super jump can take you from one planet to the next. There are ten weapons and abilities, from a shotgun to a black hole.",
      "proj.alt1": "Cosmic Rumble: a planet carved up by craters, with the weapon bar below",
      "proj.descReefy": "You feed the fish, wipe the glass and hatch new species. There are 25 tanks across seven biomes, and they keep earning while you're away.",
      "proj.altReefy": "Reefy: the aquarium, the egg shop and the species collection",
      "proj.descLGH": "You see the hotel in cutaway. Build a room, furnish it, run a shift, and use what you earn to make the hotel bigger.",
      "proj.altLGH": "Little Grand Hotel: the hotel cutaway, room decoration and build screens",
      "proj.descCenge": "The arrow-clue crossword from Turkish newspapers, on a phone. 271 puzzles and a daily one, built and checked by a generator I wrote.",
      "proj.altCenge": "Çengel Bulmaca: the home screen, a puzzle and the cat collection",
      "proj.metaArrow": "TypeScript. In closed testing.",
      "proj.descArrow": "Untangle the arrows in the right order and break the blocks around them. An IDA* solver I wrote generates and checks the 2000 levels.",
      "proj.altArrow": "Arrow Crack: a tutorial level, an arrow tangle and the colour-blind mode",
      "proj.metaNugget": "Unity, C#. In closed testing.",
      "proj.descNugget": "Panning for gold on a creek. The dredge grows as you hire a crew, then you move on to the next creek.",
      "proj.altNugget": "Nugget Creek: two dredge tiers and the creek map",
      "proj.metaBuzz": "Unity, C#. In closed testing.",
      "proj.descBuzz": "A faded garden gets its colour back as the bees carry nectar.",
      "proj.altBuzz": "Buzzfield: three stages from a faded garden to one in full bloom",
      "proj.metaDomina": "Godot, C#. In development.",
      "proj.descDomina": "You run a samurai dojo. Fights play out on their own, and the only order you can give is to retreat.",
      "proj.altDomina": "Domina: the dojo yard at night",
      "proj.metaBabel": "Unity, FishNet. In development.",
      "proj.descBabel": "Up to eight of you build the Tower of Babel together. The higher it gets, the harder it is to understand each other.",
      "proj.altBabel": "Babel: the rising tower and the building site around it",
      "proj.metaThinIce": "Unreal Engine 5, C++. In development.",
      "proj.descThinIce": "Polar night, an igloo, a stove that must not go out, and a dark hole in the ice. You are fishing.",
      "proj.altThinIce": "Thin Ice: the burning stove inside the igloo, an early look test",
      "proj.metaGodsTear": "JavaScript. In Turkish.",
      "proj.descGodsTear": "Tower defence on a picnic blanket: toy soldiers protect the bread from ants. All the graphics and sounds are made in code.",
      "proj.altGodsTear": "God's Tear: the title screen and the defence on the picnic cloth",
      "proj.metaQuizei": "TypeScript. Prototype.",
      "proj.descQuizei": "A quiz made of true facts that sound made up. On the estimates, you score by how close you get.",
      "proj.altQuizei": "Quizei: the home screen, an estimate and a comparison question",
      "proj.metaLightwake": "TypeScript, Web Audio. Prototype, in Turkish.",
      "proj.descLightwake": "The screen is dark. You tap, listen to the echo and find your way by it. You need headphones.",
      "proj.altLightwake": "Lightwake: the start screen and the paths revealed at the end of a level",
      "proj.metaPlumpet": "Python. Open source.",
      "proj.descPlumpet": "A desktop pet that gets chubbier as your Claude Code conversation gets longer. Unofficial, made by a fan.",
      "proj.altPlumpet": "Plumpet: the desktop pet, grown round below a terminal",
      "writing.date1": "July 28, 2026",
      "writing.title1": "Every planet gets its own gravity",
      "writing.date4": "August 9, 2026",
      "writing.title4": "AI security is my problem now",
      "writing.date6": "August 18, 2026",
      "writing.title6": "The four big threat categories",
      "writing.next": "Next up: VR interactions on Quest 2, the turn system in Cosmic Rumble, and my first 48 hours in MadMapper.",
      "post.back": "Back to writing",
      "post.gravity.meta": "July 28, 2026, updated January 1, 2027",
      "post.gravity.intro": "Unity gives a 2D scene one gravity vector, and it points down. Cosmic Rumble is played on small round planets, so \"down\" depends on where you're standing, and a shot fired from one planet can land on another. So I turned Unity's gravity off for the projectiles and wrote the pull myself.",
      "post.gravity.caption": "A map with two planets.",
      "post.gravity.h2Loop": "One loop per planet",
      "post.gravity.pLoop1": "Each planet has a <code>GravitySource</code> with a radius and a strength. On every physics step it collects the bodies inside its radius and pushes them all towards its centre. Shortened, it looks like this:",
      "post.gravity.pLoop2": "Where two planets overlap, a body is pulled by both. I didn't write anything extra for that, the forces just add up.",
      "post.gravity.h2Constant": "Why the pull doesn't fade with distance",
      "post.gravity.pConstant": "Real gravity weakens with the square of the distance. In a game that means an extreme pull near the core and jumps that are hard to predict. I use the same force everywhere inside the radius. Multiplying by mass cancels the mass out, so heavy and light bodies follow the same curve.",
      "post.gravity.h2Trigger": "The trigger that worked by accident",
      "post.gravity.pTrigger": "The first version used <code>OnTriggerStay2D</code>. The trigger sat on a child object without a <code>Rigidbody2D</code>, and Unity never passed its callbacks on to my script. Gravity worked anyway, because another collider on the same object happened to be marked as a trigger. Its radius didn't match the one I was setting in the Inspector. Now the planet looks for bodies itself.",
      "post.gravity.h2Sleep": "Characters asleep in mid-air",
      "post.gravity.pSleep": "Unity puts slow bodies to sleep, and I skipped the sleeping ones so I wouldn't wake them for nothing. But these planets get holes blown in them, and a character can come to rest at the edge of a crater without quite touching the ground. It fell asleep there, got no more force, and stayed hanging in the air. Now I only skip a sleeping body if it is really standing on something. My first fix missed the projectiles; those took another ten days.",
      "post.gravity.h2Up": "Which way is up",
      "post.gravity.pUp": "A character's feet should stay flat on the surface. With a single ray it twitches at the edges of small holes, so I cast three, from the left, middle and right, and average the surface directions they find. If the slope is over 75 degrees, or the character is in the air, it ignores the surface and lines up with the planet's centre.",
      "post.gravity.h2Aim": "The aiming dots",
      "post.gravity.pAim": "The dots you see while aiming run the same formula one step at a time. If the preview drifts from the physics even a little, there's no point in aiming, so when I change one I have to change the other.",
      "post.gravity.end": "The full code is in <a href=\"https://github.com/Eren-Ozcan/CosmicRumble/blob/main/Assets/Scripts/Gravity/GravitySource.cs\" target=\"_blank\" rel=\"noopener\">GravitySource.cs</a>.",
      "edu.date": "Sep 2020 – Jun 2025",
      "edu.degree": "BS in Information Systems Engineering",
      "contact.text": "Write to me at <a href=\"mailto:erenozcaan@hotmail.com\">erenozcaan@hotmail.com</a> or on <a href=\"https://linkedin.com/in/eren-ozcann\" target=\"_blank\" rel=\"noopener\">LinkedIn</a>.",
      "meta.description": "Eren Özcan makes games in Kocaeli, Türkiye: Reefy, Little Grand Hotel, Çengel Bulmaca and Cosmic Rumble."
    }
  };

  var langToggle = document.getElementById("lang-toggle");
  var metaDescEl = document.querySelector('meta[name="description"]');
  var storedLang = localStorage.getItem(LANG_KEY);
  var lang = (storedLang === "tr" || storedLang === "en") ? storedLang : "en";

  function applyLang(l) {
    lang = l;
    root.setAttribute("lang", l);
    var dict = TRANSLATIONS[l];
    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      var val = dict[el.getAttribute("data-i18n")];
      if (val != null) el.textContent = val;
    });
    document.querySelectorAll("[data-i18n-html]").forEach(function (el) {
      var val = dict[el.getAttribute("data-i18n-html")];
      if (val != null) el.innerHTML = val;
    });
    document.querySelectorAll("[data-i18n-aria-label]").forEach(function (el) {
      var val = dict[el.getAttribute("data-i18n-aria-label")];
      if (val != null) el.setAttribute("aria-label", val);
    });
    document.querySelectorAll("[data-i18n-title]").forEach(function (el) {
      var val = dict[el.getAttribute("data-i18n-title")];
      if (val != null) el.setAttribute("title", val);
    });
    document.querySelectorAll("[data-i18n-alt]").forEach(function (el) {
      var val = dict[el.getAttribute("data-i18n-alt")];
      if (val != null) el.setAttribute("alt", val);
    });
    // Only the home page has a translated description.
    if (metaDescEl && canvas) metaDescEl.setAttribute("content", dict["meta.description"]);
    if (langToggle) langToggle.setAttribute("data-active", l);
  }

  if (langToggle) {
    langToggle.addEventListener("click", function () {
      var next = lang === "en" ? "tr" : "en";
      localStorage.setItem(LANG_KEY, next);
      applyLang(next);
      if (soundOn) SOUNDS.click();
    });
  }
  applyLang(lang);
})();
