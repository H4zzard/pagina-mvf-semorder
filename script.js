(function () {
  "use strict";

  const DATE_LOCALE = "pt-BR";
  const DATE_TIME_ZONE = "America/Recife";
  const dateElement = document.querySelector("#availability-date");
  const yearElement = document.querySelector("#copyright-year");

  const dateFormatter = new Intl.DateTimeFormat(DATE_LOCALE, {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: DATE_TIME_ZONE,
  });

  const yearFormatter = new Intl.DateTimeFormat(DATE_LOCALE, {
    year: "numeric",
    timeZone: DATE_TIME_ZONE,
  });

  function getDateParts(date) {
    return dateFormatter.formatToParts(date).reduce(function (parts, part) {
      if (part.type !== "literal") {
        parts[part.type] = part.value;
      }

      return parts;
    }, {});
  }

  function updateDynamicContent() {
    const now = new Date();
    const parts = getDateParts(now);

    if (dateElement) {
      dateElement.textContent = dateFormatter.format(now);
      dateElement.dateTime = parts.year + "-" + parts.month + "-" + parts.day;
    }

    if (yearElement) {
      yearElement.textContent = yearFormatter.format(now);
    }
  }

  updateDynamicContent();

  // Atualiza também quando a aba volta ao primeiro plano e durante a troca do dia.
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden) {
      updateDynamicContent();
    }
  });

  window.setInterval(updateDynamicContent, 30 * 1000);
})();

/* Novas seções: FAQ (acordeão exclusivo) e animação de entrada. */
(function () {
  "use strict";

  // FAQ: <details> nativo funciona sem JS; aqui só garantimos uma pergunta aberta por vez
  // (fallback para navegadores sem suporte ao atributo "name" em <details>).
  const faqItems = document.querySelectorAll(".faq-item");

  faqItems.forEach(function (item) {
    item.addEventListener("toggle", function () {
      if (!item.open) {
        return;
      }

      faqItems.forEach(function (other) {
        if (other !== item && other.open) {
          other.open = false;
        }
      });
    });
  });

  // Animação de entrada: o conteúdo só fica oculto se o JS e o IntersectionObserver estiverem ativos.
  const revealTargets = document.querySelectorAll("[data-reveal]");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (!revealTargets.length || reduceMotion || !("IntersectionObserver" in window)) {
    return;
  }

  document.documentElement.classList.add("js-reveal");

  const observer = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
  );

  revealTargets.forEach(function (target) {
    observer.observe(target);
  });
})();

/* Liberação da página completa 2 minutos após a abertura. */
(function () {
  "use strict";

  const UNLOCK_DELAY_MS = 2 * 60 * 1000;
  const STORAGE_KEY = "mvf_unlock_at";
  const content = document.querySelector("#delayed-content");
  const notice = document.querySelector("#unlock-notice");
  const timer = document.querySelector("#unlock-timer");
  const message = document.querySelector("#unlock-message");

  if (!content) {
    return;
  }

  // Guarda o horário de liberação: recarregar a página não reinicia a contagem.
  let unlockAt = 0;
  try {
    unlockAt = Number(window.localStorage.getItem(STORAGE_KEY)) || 0;
    if (!unlockAt) {
      unlockAt = Date.now() + UNLOCK_DELAY_MS;
      window.localStorage.setItem(STORAGE_KEY, String(unlockAt));
    }
  } catch (error) {
    unlockAt = Date.now() + UNLOCK_DELAY_MS;
  }

  // Para revisar localmente sem esperar: adicione ?liberar=1 ao endereço.
  if (new URLSearchParams(window.location.search).get("liberar") === "1") {
    unlockAt = Date.now();
  }

  function unlock() {
    content.classList.add("is-unlocked");

    if (notice && message && timer) {
      notice.classList.add("is-done");
      message.textContent = "Página liberada! Role para baixo e veja tudo o que preparamos.";
      timer.style.display = "none";
    }
  }

  function tick() {
    const remaining = unlockAt - Date.now();

    if (remaining <= 0) {
      unlock();
      return;
    }

    if (timer) {
      const totalSeconds = Math.ceil(remaining / 1000);
      const minutes = Math.floor(totalSeconds / 60);
      const seconds = String(totalSeconds % 60).padStart(2, "0");
      timer.textContent = minutes + ":" + seconds;
    }

    window.setTimeout(tick, 250);
  }

  tick();
})();

/* Pitch: botão de compra e garantia aparecem aos 13:50 de vídeo assistido.
   Usa a função oficial do player VTurb (v4), que conta o tempo de reprodução,
   ou seja, só começa a contar depois que a pessoa dá play. */
(function () {
  "use strict";

  const PITCH_SECONDS = 13 * 60 + 50; // 830 segundos
  const HIDDEN_SELECTORS = [".esconder"];
  const player = document.querySelector("vturb-smartplayer");
  let configured = false;

  function showNow() {
    document.querySelectorAll(HIDDEN_SELECTORS.join(",")).forEach(function (el) {
      el.style.display = "block";
    });
  }

  // Para revisar localmente sem assistir até o pitch: adicione ?pitch=1 ao endereço.
  if (new URLSearchParams(window.location.search).get("pitch") === "1") {
    showNow();
    return;
  }

  if (!player) {
    return;
  }

  function configure() {
    if (configured || typeof player.displayHiddenElements !== "function") {
      return;
    }

    // persist: true -> quem já chegou ao pitch vê o botão direto ao voltar.
    // O método pode existir antes de o player terminar de iniciar e lançar erro;
    // nesse caso tentamos de novo no próximo ciclo em vez de desistir.
    try {
      player.displayHiddenElements(PITCH_SECONDS, HIDDEN_SELECTORS, { persist: true });
      configured = true;
    } catch (error) {
      configured = false;
    }
  }

  player.addEventListener("player:ready", configure);

  // O player.js carrega de forma assíncrona e pode ficar pronto antes deste script.
  configure();
  let attempts = 0;
  const poll = window.setInterval(function () {
    attempts += 1;
    configure();
    if (configured || attempts > 120) {
      window.clearInterval(poll);
    }
  }, 500);
})();

