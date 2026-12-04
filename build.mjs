// Static site builder for مدافع · Human Rights Defender (hrdefender.org)
// Usage:  node build.mjs          -> writes the finished site to ./dist
//         node build.mjs --serve  -> builds, then serves ./dist on http://localhost:8080
// No dependencies. Pages live in src/fa/*.html (Farsi, site root) and src/en/*.html (/en/).
// Each page starts with:  <!--meta {"title": "...", "description": "...", "nav": "home"} -->

import { readFileSync, writeFileSync, mkdirSync, cpSync, rmSync, existsSync, statSync } from "node:fs";
import { join, extname } from "node:path";
import { createServer } from "node:http";

// ---- Site settings: edit these -------------------------------------------
const CONFIG = {
  domain: "hrdefender.org",
  siteUrl: "https://hrdefender.org",
  email: "info@hrdefender.org",          // public address; Namecheap forwards it to the editor's private inbox
  // Both forms post here. FormSubmit emails each submission to the address in the URL.
  // After activation you may swap the address for the random alias FormSubmit sends, to hide it from the page source.
  // Empty string = the forms open an email draft instead.
  formEndpoint: "https://formsubmit.co/ajax/info@hrdefender.org",
  year: new Date().getFullYear(),
};
// ---------------------------------------------------------------------------

const PAGES = ["index", "about", "journal", "contribute", "contact", "editorial", "privacy", "thanks"];
const UNLISTED = ["thanks"]; // not in sitemap, marked noindex

const T = {
  fa: {
    dir: "rtl", other: "en", siteName: "مدافع · حقوق بشر",
    skip: "پرش به محتوا", menu: "منو",
    nav: [["index", "خانه"], ["about", "دربارهٔ مدافع"], ["contact", "تماس"]],
    copy: "کلیه حقوق مادی و معنوی به صاحب امتیاز ماهنامه تعلق دارد.",
    sub: {
      title: "درخواست اشتراک", email: "ایمیل شما", emailLabel: "نشانی ایمیل",
      langLegend: "زبان دریافت", submit: "ثبت درخواست",
      fine: `ایمیل شما فقط برای ارسال نشریه به کار می‌رود. <a href="privacy.html">حریم خصوصی</a>`,
      invalid: "لطفاً یک نشانی ایمیل درست وارد کنید.", sending: "در حال ارسال…",
      ok: "درخواست شما ثبت شد. سپاس از همراهی‌تان.", error: "ارسال انجام نشد. لطفاً دوباره تلاش کنید یا به ما ایمیل بزنید.",
      mail: "برنامهٔ ایمیل شما باز شد؛ با ارسال آن، درخواستتان ثبت می‌شود.", mailSubject: "درخواست اشتراک ماهنامهٔ مدافع",
    },
    contact: {
      name: "نام (یا نام مستعار)", email: "ایمیل", topic: "موضوع", message: "پیام",
      topics: ["ارسال مقاله", "همکاری", "اشتراک", "گزارش خطا", "سایر"],
      note: "اطلاعات حساس یا هویتی را در این فرم ننویسید.",
      attach: "فایل ضمیمه", choose: "انتخاب فایل", noFile: "فایلی انتخاب نشده است",
      attachHint: "فقط فایل Word با پسوند doc یا docx، حداکثر ۱۰ مگابایت",
      badType: "فقط فایل Word با پسوند doc یا docx پذیرفته می‌شود.", tooBig: "حجم فایل بیش از ۱۰ مگابایت است.",
      submit: "ارسال پیام", ok: "پیام شما دریافت شد. به‌زودی پاسخ می‌دهیم.", mailSubject: "پیام تازه از وبگاه مدافع",
    },
  },
  en: {
    dir: "ltr", other: "fa", siteName: "Human Rights Defender",
    skip: "Skip to content", menu: "Menu",
    nav: [["index", "Home"], ["about", "About"], ["contact", "Contact"]],
    copy: "All material and moral rights belong to the proprietor of the journal.",
    sub: {
      title: "Subscribe", email: "Your email", emailLabel: "Email address",
      langLegend: "Language", submit: "Sign up",
      fine: `We use your email only to send the journal. <a href="privacy.html">Privacy</a>`,
      invalid: "Please enter a valid email address.", sending: "Sending…",
      ok: "You're on the list. Thank you for your support.", error: "Something went wrong. Please try again or email us.",
      mail: "Your email app has opened; send the message to complete your sign-up.", mailSubject: "Subscription request: Human Rights Defender",
    },
    contact: {
      name: "Name (or pseudonym)", email: "Email", topic: "Subject", message: "Message",
      topics: ["Article submission", "Collaboration", "Subscription", "Report an error", "Other"],
      note: "Please do not put sensitive or identifying information in this form.",
      attach: "Attachment", choose: "Choose file", noFile: "No file chosen", attachHint: "Word files only (.doc or .docx), up to 10 MB",
      badType: "Only Word files (.doc or .docx) are accepted.", tooBig: "The file is larger than 10 MB.",
      submit: "Send message", ok: "Thank you. Your message has arrived and we will reply soon.", mailSubject: "New message from the Human Rights Defender website",
    },
  },
};

function toFa(n) { return String(n).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[d]); }
const href = (page) => (page === "index" ? "./" : `${page}.html`);
const esc = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

function brand(homeHref) {
  return `<a class="brand" href="${homeHref}" lang="fa" dir="rtl" aria-label="مدافع، حقوق بشر · Human Rights Defender">
        <span class="brand__row"><span class="brand__name">مدافع</span><span class="brand__tag">حقوق بشر</span></span>
        <span class="brand__latin" lang="en">Human Rights Defender</span>
      </a>`;
}

function formAttrs(lang, subject) {
  const s = T[lang].sub;
  return `method="post" novalidate data-form data-endpoint="${CONFIG.formEndpoint}" data-mailto="${CONFIG.email}" data-mail-subject="${esc(subject)}"
        data-msg-invalid="${esc(s.invalid)}" data-msg-sending="${esc(s.sending)}" data-msg-error="${esc(s.error)}" data-msg-mail="${esc(s.mail)}"`;
}

function hiddenFields(subject) {
  return `<input type="hidden" name="_subject" value="${esc(subject)}">
        <input type="hidden" name="_template" value="table">
        <input type="text" name="_honey" class="visually-hidden" tabindex="-1" autocomplete="off" aria-hidden="true">`;
}

function contactForm(lang) {
  const c = T[lang].contact;
  const options = c.topics.map((x) => `<option>${x}</option>`).join("");
  // Normal (non-AJAX) multipart post so attachments go through; FormSubmit then redirects to our thank-you page.
  // _captcha=false: FormSubmit's captcha is Google reCAPTCHA, which is often blocked in Iran; the _honey field catches bots.
  const action = CONFIG.formEndpoint.replace("/ajax/", "/");
  const thanks = `${CONFIG.siteUrl}/${lang === "fa" ? "" : "en/"}thanks.html`;
  return `<form class="contact-form" id="message-form" ${formAttrs(lang, c.mailSubject)} data-native action="${action}" enctype="multipart/form-data"
        data-msg-ok="${esc(c.ok)}" data-msg-bad-type="${esc(c.badType)}" data-msg-too-big="${esc(c.tooBig)}">
        ${hiddenFields(c.mailSubject)}
        <input type="hidden" name="_next" value="${thanks}">
        <input type="hidden" name="_captcha" value="false">
        <div class="field"><label for="cf-name">${c.name}</label><input id="cf-name" name="name" type="text" autocomplete="name"></div>
        <div class="field"><label for="cf-email">${c.email} <span aria-hidden="true">*</span></label><input id="cf-email" name="email" type="email" autocomplete="email" required dir="ltr"></div>
        <div class="field"><label for="cf-topic">${c.topic}</label><select id="cf-topic" name="topic">${options}</select></div>
        <div class="field"><label for="cf-message">${c.message} <span aria-hidden="true">*</span></label><textarea id="cf-message" name="message" rows="7" required></textarea></div>
        <div class="field field--file"><span class="field-label" id="cf-file-label">${c.attach}</span>
          <div class="file-picker">
            <input id="cf-file" class="file-input" name="attachment" type="file" data-ext=".doc,.docx" data-max="10485760"
              accept=".doc,.docx,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document" aria-labelledby="cf-file-label" aria-describedby="cf-file-hint">
            <label class="file-btn" for="cf-file">${c.choose}</label>
            <span class="file-name" data-empty="${esc(c.noFile)}">${c.noFile}</span>
          </div>
          <span class="field-hint" id="cf-file-hint">${c.attachHint}</span></div>
        <p class="field-note">${c.note}</p>
        <button class="btn btn--solid" type="submit">${c.submit}</button>
        <p class="form-status" role="status" aria-live="polite"></p>
      </form>`;
}

function subscribe(lang) {
  const s = T[lang].sub;
  return `<section class="subscribe" id="subscribe" aria-labelledby="subscribe-title">
    <div class="wrap">
      <h2 id="subscribe-title">${s.title}</h2>
      <form class="subscribe__form" ${formAttrs(lang, s.mailSubject)} data-msg-ok="${esc(s.ok)}">
        ${hiddenFields(s.mailSubject)}
        <label class="visually-hidden" for="sub-email">${s.emailLabel}</label>
        <input class="subscribe__input" id="sub-email" type="email" name="email" placeholder="${s.email}" autocomplete="email" required dir="ltr">
        <fieldset class="subscribe__langs">
          <legend class="visually-hidden">${s.langLegend}</legend>
          <label><input type="radio" name="language" value="fa"${lang === "fa" ? " checked" : ""}> <span lang="fa">فارسی</span></label>
          <label><input type="radio" name="language" value="en"${lang === "en" ? " checked" : ""}> <span lang="en">English</span></label>
        </fieldset>
        <button class="btn btn--light" type="submit">${s.submit}</button>
        <p class="subscribe__status form-status" role="status" aria-live="polite"></p>
      </form>
      <p class="subscribe__fine">${s.fine}</p>
    </div>
  </section>`;
}

function layout({ lang, page, meta, body }) {
  const t = T[lang];
  const o = T[t.other];
  const root = lang === "fa" ? "" : "../";
  const otherPrefix = lang === "fa" ? "en/" : "../";
  const urlFa = `${CONFIG.siteUrl}/${page === "index" ? "" : page + ".html"}`;
  const urlEn = `${CONFIG.siteUrl}/en/${page === "index" ? "" : page + ".html"}`;
  const canonical = lang === "fa" ? urlFa : urlEn;
  const title = page === "index" ? `${t.siteName} | ${meta.title}` : `${meta.title} | ${t.siteName}`;
  const navItems = t.nav.map(([p, label]) =>
    `<li><a class="nav__link" href="${href(p)}"${p === meta.nav ? ' aria-current="page"' : ""}>${label}</a></li>`).join("\n          ");
  const langSwitch = lang === "fa"
    ? `<a href="${otherPrefix}${href(page)}" hreflang="en" lang="en" class="lang__en">English</a><span class="lang__sep" aria-hidden="true"></span><span aria-current="true">فارسی</span>`
    : `<span aria-current="true" class="lang__en">English</span><span class="lang__sep" aria-hidden="true"></span><a href="${otherPrefix}${href(page)}" hreflang="fa" lang="fa">فارسی</a>`;

  return `<!DOCTYPE html>
<html lang="${lang}" dir="${t.dir}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>${title}</title>
  <meta name="description" content="${esc(meta.description)}">${meta.noindex ? `
  <meta name="robots" content="noindex">` : ""}
  <link rel="canonical" href="${canonical}">
  <link rel="alternate" hreflang="fa" href="${urlFa}">
  <link rel="alternate" hreflang="en" href="${urlEn}">
  <link rel="alternate" hreflang="x-default" href="${urlFa}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="${t.siteName}">
  <meta property="og:title" content="${esc(meta.title)}">
  <meta property="og:description" content="${esc(meta.description)}">
  <meta property="og:url" content="${canonical}">
  <meta property="og:image" content="${CONFIG.siteUrl}/assets/img/og.jpg">
  <meta property="og:locale" content="${lang === "fa" ? "fa_IR" : "en_US"}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="theme-color" content="#7a1f2c">
  <link rel="icon" href="${root}assets/img/favicon.svg" type="image/svg+xml">
  <link rel="preload" href="${root}assets/fonts/${lang === "fa" ? "vazirmatn-var" : "source-sans-3-latin-wght-normal"}.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="${root}assets/fonts/noto-naskh-arabic-arabic-700-normal.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="${root}assets/css/site.css">
  <script src="${root}assets/js/site.js" defer></script>
</head>
<body>
  <a class="skip-link" href="#main">${t.skip}</a>
  <header class="site-header">
    <div class="wrap site-header__inner">
      ${brand(href("index"))}
      <button class="menu-toggle" type="button" aria-expanded="false" aria-controls="site-nav"><span></span><span class="visually-hidden">${t.menu}</span></button>
      <nav class="nav" id="site-nav" aria-label="${lang === "fa" ? "ناوبری اصلی" : "Main"}">
        <ul class="nav__list">
          ${navItems}
        </ul>
        <div class="lang">${langSwitch}</div>
      </nav>
    </div>
  </header>

  <main id="main">
${body.replace(/\{\{subscribe\}\}/g, subscribe(lang)).replace(/\{\{contactform\}\}/g, contactForm(lang)).replace(/\{\{email\}\}/g, CONFIG.email)}
  </main>

  <footer class="site-footer">
    <div class="wrap site-footer__inner">
      <div class="footer-brand">
        ${brand(href("index"))}
      </div>
      <p class="footer-copy">${t.copy}</p>
    </div>
  </footer>
</body>
</html>
`;
}

function build() {
  rmSync("dist", { recursive: true, force: true });
  mkdirSync("dist/en", { recursive: true });
  cpSync("assets", "dist/assets", { recursive: true });
  for (const lang of ["fa", "en"]) {
    for (const page of PAGES) {
      const src = readFileSync(join("src", lang, `${page}.html`), "utf8");
      const m = src.match(/^<!--meta\s+([\s\S]*?)-->\s*/);
      if (!m) throw new Error(`Missing meta header in src/${lang}/${page}.html`);
      const meta = JSON.parse(m[1]);
      const out = layout({ lang, page, meta, body: src.slice(m[0].length) });
      writeFileSync(join("dist", lang === "fa" ? "" : "en", `${page}.html`), out);
    }
  }
  // 404 page (GitHub Pages / Netlify / Cloudflare all serve /404.html)
  writeFileSync("dist/404.html", layout({ lang: "fa", page: "index", meta: { title: "صفحه پیدا نشد", description: "این صفحه وجود ندارد.", nav: "" },
    body: `<section class="page-head"><div class="wrap"><h1>صفحه پیدا نشد</h1><p>نشانی را بررسی کنید یا به <a href="/">صفحهٔ نخست</a> بروید. <span lang="en" dir="ltr">Page not found. <a href="/en/">Go to the English home page</a>.</span></p></div></section>` })
    .replace(/href="(?!https?:|#|\/|mailto:)([^"]*)"/g, 'href="/$1"').replace(/src="(?!https?:|\/)([^"]*)"/g, 'src="/$1"').replace(/href="\/\.\/"/g, 'href="/"'));
  // PREVIEW=1 also renders the article template to dist/article-preview.html for checking (CI never sets it)
  if (process.env.PREVIEW) {
    const src = readFileSync("src/_templates/article-fa.html", "utf8");
    const m = src.match(/^<!--meta\s+([\s\S]*?)-->\s*/);
    writeFileSync("dist/article-preview.html", layout({ lang: "fa", page: "journal", meta: JSON.parse(m[1]), body: src.slice(m[0].length) }));
  }
  writeFileSync("dist/CNAME", CONFIG.domain + "\n");
  writeFileSync("dist/.nojekyll", "");
  writeFileSync("dist/robots.txt", `User-agent: *\nAllow: /\nSitemap: ${CONFIG.siteUrl}/sitemap.xml\n`);
  const urls = PAGES.filter((p) => !UNLISTED.includes(p)).flatMap((p) => ["", "en/"].map((pre) => `  <url><loc>${CONFIG.siteUrl}/${pre}${p === "index" ? "" : p + ".html"}</loc></url>`));
  writeFileSync("dist/sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`);
  console.log(`Built ${PAGES.length * 2 + 1} pages into ./dist`);
}

function serve(port = 8080) {
  const types = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml",
    ".jpg": "image/jpeg", ".png": "image/png", ".woff2": "font/woff2", ".xml": "application/xml", ".txt": "text/plain" };
  createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
    if (p.endsWith("/")) p += "index.html";
    let file = join("dist", p);
    if (!file.startsWith("dist") || !existsSync(file) || statSync(file).isDirectory()) { file = "dist/404.html"; res.statusCode = 404; }
    res.setHeader("Content-Type", types[extname(file)] || "application/octet-stream");
    res.end(readFileSync(file));
  }).listen(port, () => console.log(`Serving on http://localhost:${port}`));
}

build();
if (process.argv.includes("--serve")) serve(Number(process.env.PORT) || 8080);
