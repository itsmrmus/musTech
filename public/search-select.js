// Recherche dans les listes Wilaya / Commune des formulaires de commande.
// Le <select> reste la source de vérité : le reste du code ne change pas.
(function () {
  const IDS = ["wilaya-select", "checkout-commune", "pm-wilaya", "pm-commune", "co-wilaya", "co-commune"];

  // Ignore accents, espaces et apostrophes : "bejaia" trouve "Béjaïa"
  const norm = (s) =>
    s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9\u0600-\u06ff]/g, "");

  function enhance(select) {
    const input = document.createElement("input");
    input.type = "text";
    input.autocomplete = "off";
    input.className = select.className;
    input.style.cssText = select.style.cssText;
    input.style.width = "100%";
    input.setAttribute("role", "combobox");
    input.setAttribute("aria-expanded", "false");
    const label = select.closest("div")?.querySelector("label");
    if (label) input.setAttribute("aria-label", label.textContent.trim());

    const list = document.createElement("div");
    list.setAttribute("role", "listbox");
    list.style.cssText =
      "display:none;max-height:200px;overflow-y:auto;margin-top:4px;border:1px solid #ddd;border-radius:8px;background:#fff;color:#222;text-align:left;font-size:0.85rem";

    select.style.display = "none";
    select.after(input, list);

    let matches = [];
    let active = 0;

    // Affiche dans le champ la valeur choisie dans le <select>
    function sync() {
      const opt = select.options[select.selectedIndex];
      input.value = opt && opt.value !== "" ? opt.text : "";
      input.placeholder = select.options[0]?.text || "";
      input.disabled = select.disabled;
    }

    function close() {
      list.style.display = "none";
      input.setAttribute("aria-expanded", "false");
    }

    function choose(index) {
      select.selectedIndex = index;
      select.dispatchEvent(new Event("change", { bubbles: true }));
      sync();
      close();
    }

    function highlight() {
      [...list.children].forEach((row, i) => {
        row.style.background = i === active ? "#e9f7ef" : "";
        row.setAttribute("aria-selected", i === active);
      });
      list.children[active]?.scrollIntoView({ block: "nearest" });
    }

    function render(query) {
      const q = norm(query);
      matches = [...select.options].filter(
        (o) => o.value !== "" && (!q || norm(o.text.split(" —")[0]).includes(q) || o.dataset.id === q),
      );
      active = 0;
      list.textContent = "";
      matches.forEach((o) => {
        const row = document.createElement("div");
        row.setAttribute("role", "option");
        row.textContent = o.text;
        row.style.cssText = "padding:8px 12px;cursor:pointer";
        // mousedown : empêche le champ de perdre le focus avant le clic
        row.addEventListener("mousedown", (e) => e.preventDefault());
        row.addEventListener("click", (e) => {
          e.preventDefault();
          choose(o.index);
        });
        list.appendChild(row);
      });
      if (!matches.length) {
        const empty = document.createElement("div");
        empty.textContent = "Aucun résultat";
        empty.style.cssText = "padding:8px 12px;color:#888";
        list.appendChild(empty);
      }
      list.style.display = "block";
      input.setAttribute("aria-expanded", "true");
      if (matches.length) highlight();
    }

    input.addEventListener("focus", () => {
      input.select();
      render("");
    });
    input.addEventListener("click", () => {
      if (list.style.display === "none") render("");
    });
    input.addEventListener("input", () => render(input.value));
    input.addEventListener("blur", () => {
      close();
      sync();
    });
    input.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        if (list.style.display === "none") return render("");
        const step = e.key === "ArrowDown" ? 1 : -1;
        active = Math.max(0, Math.min(matches.length - 1, active + step));
        highlight();
      } else if (e.key === "Enter") {
        e.preventDefault();
        if (list.style.display !== "none" && matches[active]) choose(matches[active].index);
      } else if (e.key === "Escape") {
        close();
        sync();
      }
    });

    // Suit les changements faits par le code (liste rechargée, valeur remise à zéro)
    new MutationObserver(sync).observe(select, { childList: true, subtree: true, attributes: true, attributeFilter: ["disabled"] });
    select.addEventListener("change", sync);
    ["value", "selectedIndex"].forEach((prop) => {
      const base = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, prop);
      Object.defineProperty(select, prop, {
        get: () => base.get.call(select),
        set: (v) => {
          base.set.call(select, v);
          sync();
        },
      });
    });
    sync();
  }

  const init = () => IDS.forEach((id) => {
    const select = document.getElementById(id);
    if (select) enhance(select);
  });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
