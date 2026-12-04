/* مدافع · Human Rights Defender — small, dependency-free enhancements.
   The site works fully without JavaScript; this only adds polish. */
(function () {
  "use strict";
  var doc = document.documentElement;
  doc.classList.add("js");

  /* Header: shrink + shadow after scrolling */
  var header = document.querySelector(".site-header");
  function onScroll() {
    if (header) header.classList.toggle("is-scrolled", window.scrollY > 12);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* Mobile menu */
  var toggle = document.querySelector(".menu-toggle");
  var nav = document.getElementById("site-nav");
  function setMenu(open) {
    if (!toggle || !nav) return;
    toggle.setAttribute("aria-expanded", String(open));
    nav.classList.toggle("is-open", open);
    document.body.style.overflow = open ? "hidden" : "";
    if (header) doc.style.setProperty("--header-h", header.offsetHeight + "px");
  }
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      setMenu(toggle.getAttribute("aria-expanded") !== "true");
    });
    nav.addEventListener("click", function (e) {
      if (e.target.closest("a")) setMenu(false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
        setMenu(false);
        toggle.focus();
      }
    });
    window.matchMedia("(min-width: 961px)").addEventListener("change", function (m) {
      if (m.matches) setMenu(false);
    });
  }

  /* Reveal on scroll */
  var items = document.querySelectorAll(".reveal, .hero__media");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    items.forEach(function (el) { io.observe(el); });
    /* safety net: never leave content hidden (e.g. print, odd browsers) */
    window.addEventListener("beforeprint", function () { items.forEach(function (el) { el.classList.add("is-visible"); }); });
  } else {
    items.forEach(function (el) { el.classList.add("is-visible"); });
  }

  /* Custom file picker: show the chosen file name, clear old errors */
  document.querySelectorAll(".file-input").forEach(function (input) {
    input.addEventListener("change", function () {
      var picker = input.closest(".file-picker");
      var label = picker.querySelector(".file-name");
      var f = input.files[0];
      label.textContent = f ? f.name : label.dataset.empty;
      picker.classList.toggle("has-file", !!f);
      var st = input.form && input.form.querySelector(".form-status");
      if (st) { st.textContent = ""; st.dataset.kind = ""; }
    });
  });

  /* Forms (subscription + contact).
     Every <form data-form> posts to its data-endpoint (FormSubmit AJAX API,
     which emails the submission to the journal inbox). With no endpoint it
     falls back to opening an email draft. */
  document.querySelectorAll("form[data-form]").forEach(function (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var status = form.querySelector(".form-status");
      var t = form.dataset;
      var button = form.querySelector("[type=submit]");
      function say(msg, kind) {
        status.textContent = msg;
        status.dataset.kind = kind || "";
      }
      if (!form.checkValidity()) {
        say(t.msgInvalid, "error");
        var bad = form.querySelector(":invalid");
        if (bad) bad.focus();
        return;
      }
      var fileInput = form.querySelector("input[type=file]");
      var file = fileInput && fileInput.files[0];
      if (file) {
        var exts = (fileInput.dataset.ext || "").split(",");
        var name = file.name.toLowerCase();
        if (!exts.some(function (x) { return name.slice(-x.length) === x; })) { say(t.msgBadType, "error"); fileInput.focus(); return; }
        if (file.size > Number(fileInput.dataset.max || Infinity)) { say(t.msgTooBig, "error"); fileInput.focus(); return; }
      }
      if (form.hasAttribute("data-native") && t.endpoint) {
        /* real browser submission (needed for attachments); FormSubmit redirects to the thank-you page */
        say(t.msgSending);
        button.disabled = true;
        form.submit();
        return;
      }
      var data = new FormData(form);
      if (!t.endpoint) {
        var lines = [];
        data.forEach(function (v, k) { if (k.charAt(0) !== "_") lines.push(k + ": " + v); });
        window.location.href = "mailto:" + t.mailto + "?subject=" + encodeURIComponent(t.mailSubject) +
          "&body=" + encodeURIComponent(lines.join(String.fromCharCode(10)));
        say(t.msgMail);
        return;
      }
      say(t.msgSending);
      button.disabled = true;
      fetch(t.endpoint, { method: "POST", headers: { Accept: "application/json" }, body: data })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (b) { return { ok: r.ok, body: b }; }); })
        .then(function (res) {
          if (!res.ok || String(res.body.success) === "false") throw new Error(res.body.message || "failed");
          say(t.msgOk, "ok");
          form.reset();
        })
        .catch(function () { say(t.msgError, "error"); })
        .then(function () { button.disabled = false; });
    });
  });
})();
