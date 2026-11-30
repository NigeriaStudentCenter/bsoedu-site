(function () {
  // Mobile menu
  var toggle = document.querySelector(".menu-toggle");
  var nav = document.getElementById("site-nav");
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = toggle.getAttribute("aria-expanded") === "true";
      toggle.setAttribute("aria-expanded", String(!open));
      nav.classList.toggle("open", !open);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("open")) {
        toggle.setAttribute("aria-expanded", "false");
        nav.classList.remove("open");
        toggle.focus();
      }
    });
  }

  // Footer year
  document.querySelectorAll("[data-year]").forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });

  // Pre-select "I am..." on the contact form from ?for=
  var who = new URLSearchParams(location.search).get("for");
  var sel = document.getElementById("f-who");
  if (who && sel) {
    for (var i = 0; i < sel.options.length; i++) {
      if (sel.options[i].value === who) sel.selectedIndex = i;
    }
  }

  // Bring the safety notice above the form for people asking about returning
  var safety = document.querySelector(".contact-aside .safety");
  var wrap = document.querySelector(".form-wrap");
  if (sel && safety && wrap) {
    var home = safety.parentNode, next = safety.nextSibling;
    var place = function () {
      if (sel.value === "Return") wrap.insertBefore(safety, wrap.firstChild);
      else home.insertBefore(safety, next);
    };
    sel.addEventListener("change", place);
    place();
  }

  // Enquiry form (FormSubmit AJAX)
  var form = document.getElementById("enquiry-form");
  if (form) {
    var status = document.getElementById("form-status");
    var endpoint = form.getAttribute("data-endpoint");
    if (!endpoint) {
      form.querySelector("button[type=submit]").disabled = true;
      status.className = "form-status err";
      status.textContent = "This preview build has no inbox configured, so the form is switched off.";
    }
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!endpoint) return;
      if (!form.reportValidity()) return;
      var btn = form.querySelector("button[type=submit]");
      btn.disabled = true;
      btn.textContent = "Sending…";
      var data = new FormData(form);
      var who = data.get("who") || "General";
      data.append("_subject", "New BSOE enquiry: " + who);
      data.append("_template", "table");
      fetch(endpoint, { method: "POST", headers: { Accept: "application/json" }, body: data })
        .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
        .then(function (res) {
          if (!res.ok || String(res.j.success) === "false") throw new Error(res.j.message || "Failed");
          form.reset();
          status.className = "form-status ok";
          status.textContent = "Thank you. Your message has reached our team, and we will reply within one working day to arrange your call.";
          btn.textContent = "Sent";
        })
        .catch(function () {
          status.className = "form-status err";
          status.textContent = "Sorry, the message didn't send. Please try again, or email us directly using the address on this page.";
          btn.disabled = false;
          btn.textContent = "Send my enquiry";
        });
    });
  }
})();
