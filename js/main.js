/* ════════════════════════════════════════════════════════════════════════
   SAMAREH JACK — THE OFFICE · main logic

   You shouldn't need to edit this file; the room is configured in
   js/config.js. This file is organized so you CAN read and change it:

   TABLE OF CONTENTS
   [1] Setup — element handles, session storage helpers
   [2] Hotspots — built from ROOM_OBJECTS
   [3] Highlight model — beckon / reveal / shimmer rules
   [4] Examine card — object popups
   [5] Welcome flow — the guest chair conversation
   [6] Modal plumbing — open/close/escape, shared by both cards
   [7] Room layout & panning — sizing, centering, drag-to-pan
   [8] The door — idle, walk-up, swing, step-in
   [9] Boot — what runs on page load
   ════════════════════════════════════════════════════════════════════════ */

(function () {
  "use strict";

  /* [1] ─── SETUP ──────────────────────────────────────────────────────── */

  var reducedMotion =
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ?edit on the URL switches the site into polygon-tracing mode
     (see js/editor.js). Main logic skips the door and stays out of
     the editor's way. */
  var EDIT_MODE = new URLSearchParams(window.location.search).has("edit");

  var viewport = document.getElementById("viewport");
  var room = document.getElementById("room");
  var roomImg = document.getElementById("room-img");

  /* Which photo of the room: ?time= forces one (handy for previewing);
     otherwise the visitor's local hour decides (ROOM_SCHEDULE in config).
     Edit mode always traces on the standard daytime photo. */
  function pickRoomTime() {
    var forced = new URLSearchParams(window.location.search).get("time");
    if (EDIT_MODE) return "day";
    if (forced && ROOM_IMAGES[forced]) return forced;
    var now = new Date();
    var h = now.getHours() + now.getMinutes() / 60;
    for (var i = 0; i < ROOM_SCHEDULE.length; i++) {
      var s = ROOM_SCHEDULE[i];
      var inRange = s.from < s.to ? (h >= s.from && h < s.to)
                                  : (h >= s.from || h < s.to);
      if (inRange) return s.time;
    }
    return "day";
  }
  var roomTime = pickRoomTime();
  var roomSrc = ROOM_IMAGES[roomTime];
  roomImg.src = roomSrc;
  var lookAround = document.getElementById("look-around");

  var doorOverlay = document.getElementById("door-overlay");
  var doorZoom = document.getElementById("door-zoom");
  var doorPos = document.getElementById("door-pos");
  var doorImg = document.getElementById("door-img");           /* the hallway photo */
  var doorLeaf = document.getElementById("door-leaf");
  var doorPlate = document.getElementById("door-plate");        /* rides the zoom */
  var doorLeafPlate = document.getElementById("door-leaf-plate"); /* on the swing */

  var examineBackdrop = document.getElementById("examine-backdrop");
  var examineTitle = document.getElementById("examine-title");
  var examineText = document.getElementById("examine-text");
  var examineBlurb = document.getElementById("examine-blurb");
  var examineActions = document.getElementById("examine-actions");
  var examineStay = document.getElementById("examine-stay");

  var welcomeBackdrop = document.getElementById("welcome-backdrop");
  var welcomeTitle = document.getElementById("welcome-title");
  var welcomeIntro = document.getElementById("welcome-intro");
  var welcomeOptions = document.getElementById("welcome-options");
  var welcomeResponse = document.getElementById("welcome-response");
  var welcomeActions = document.getElementById("welcome-actions");
  var welcomePrompt = document.getElementById("welcome-prompt");
  var welcomeDone = document.getElementById("welcome-done");

  var whyBackdrop = document.getElementById("why-backdrop");
  var whyLink = document.getElementById("why-link");
  var whyClose = document.getElementById("why-close");
  var whyEyebrow = document.getElementById("why-eyebrow");
  var whyTitle = document.getElementById("why-title");
  var whyBody = document.getElementById("why-body");
  var whyCard = whyBackdrop.querySelector(".card");

  var siteWrapper = document.getElementById("site-wrapper");
  var wrapperFrame = document.getElementById("wrapper-frame");
  var wrapperTitle = document.getElementById("wrapper-title");
  var wrapperBack = document.getElementById("wrapper-back");
  var wrapperNewtab = document.getElementById("wrapper-newtab");

  var aboutBackdrop = document.getElementById("about-backdrop");
  var aboutEyebrow = document.getElementById("about-eyebrow");
  var aboutTitle = document.getElementById("about-title");
  var aboutTeaser = document.getElementById("about-teaser");
  var aboutFull = document.getElementById("about-full");
  var aboutMore = document.getElementById("about-more");
  var aboutClose = document.getElementById("about-close");
  var aboutCard = aboutBackdrop.querySelector(".card");

  var contactBackdrop = document.getElementById("contact-backdrop");
  var contactEyebrow = document.getElementById("contact-eyebrow");
  var contactTitle = document.getElementById("contact-title");
  var contactIntro = document.getElementById("contact-intro");
  var contactForm = document.getElementById("contact-form");
  var contactSubmit = document.getElementById("contact-submit");
  var contactClose = document.getElementById("contact-close");
  var contactStatus = document.getElementById("contact-status");
  var contactDoneActions = document.getElementById("contact-done-actions");
  var contactDoneClose = document.getElementById("contact-done-close");

  var guestbookBackdrop = document.getElementById("guestbook-backdrop");
  var guestbookEyebrow = document.getElementById("guestbook-eyebrow");
  var guestbookTitle = document.getElementById("guestbook-title");
  var guestbookEntries = document.getElementById("guestbook-entries");
  var guestbookListView = document.getElementById("guestbook-list-view");
  var guestbookSignView = document.getElementById("guestbook-sign-view");
  var guestbookSignOpen = document.getElementById("guestbook-sign-open");
  var guestbookClose = document.getElementById("guestbook-close");
  var guestbookPrompt = document.getElementById("guestbook-prompt");
  var guestbookSubmit = document.getElementById("guestbook-submit");
  var guestbookBack = document.getElementById("guestbook-back");
  var guestbookThanks = document.getElementById("guestbook-thanks");
  var guestbookDoneActions = document.getElementById("guestbook-done-actions");
  var guestbookDoneClose = document.getElementById("guestbook-done-close");
  var guestbookCard = guestbookBackdrop.querySelector(".card");

  var directoryOpen = document.getElementById("directory-open");
  var directoryBackdrop = document.getElementById("directory-backdrop");
  var directoryEyebrow = document.getElementById("directory-eyebrow");
  var directoryTitle = document.getElementById("directory-title");
  var directoryIntro = document.getElementById("directory-intro");
  var directoryList = document.getElementById("directory-list");
  var directoryClose = document.getElementById("directory-close");

  /* State lives in memory only, so every page load is a fresh visit:
     the door plays each time, and the shimmer resets — something you
     clicked on a previous visit shimmers again until you click it THIS
     visit. Nothing is remembered across refreshes by design. */
  var state = { welcomeSeen: false, choice: null, visited: [] };
  function welcomeSeen() { return state.welcomeSeen; }
  function visited() { return state.visited; }
  function markVisited(id) {
    if (state.visited.indexOf(id) === -1) state.visited.push(id);
  }
  function visitorChoice() { return state.choice; }

  /* [2] ─── HOTSPOTS ───────────────────────────────────────────────────
     For each object in config: an invisible button (the hitbox) and a
     glow layer (the room image clipped to the object's outline).      */

  var glowWraps = {};     /* id → ARRAY of glow elements (one per shape) */
  var iconEls = {};       /* id → the beckon-mote anchor, or null if no icon */
  var titleEls = {};      /* id → the hover title above the object, or null   */

  /* The short name the mote shows on hover. The in-room panels (about,
     contact, guest book, welcome) have no visitor `title`, so give them the
     same plain names the directory uses; everything else shows its title. */
  function displayName(obj) {
    if (obj.welcome) return "Take a seat";
    if (obj.about) return "About me";
    if (obj.contact) return "Contact";
    if (obj.guestbook) return "Guest book";
    return obj.title || obj.label || "";
  }

  /* What a click on any of an object's parts does. */
  function activate(obj) {
    if (obj.welcome) openWelcome();
    else if (obj.about) openAbout(obj);
    else if (obj.contact) openContact(obj);
    else if (obj.guestbook) openGuestbook(obj);
    else openExamine(obj);
  }

  /* Light (or unlight) every one of an object's parts together, so a
     two-piece object — e.g. a chair split by the desk — responds as one.
     The mote lights with them. */
  function setHover(id, on) {
    glowWraps[id].forEach(function (w) { w.classList.toggle("lit", on); });
    if (iconEls[id]) iconEls[id].classList.toggle("lit", on);
    if (titleEls[id]) titleEls[id].classList.toggle("lit", on);
  }

  /* Move an object's mote into a state, mirroring its glow. The mote's grow
     envelope (css) scales it in from nothing and out to nothing on its own;
     here we just carry the same class the glow gets, so their breaths start
     together and stay in phase. `restart` forces a fresh start (the reveal
     pulse); resting states leave the breath running so re-settling is calm. */
  function setIconState(id, cls, restart) {
    var icon = iconEls[id];
    if (!icon) return;
    icon.classList.remove("beckon", "reveal", "shimmer", "still");
    if (restart) void icon.offsetWidth;
    if (cls) icon.classList.add(cls);
  }

  /* The beckon mote is a "ring ping" — a dot ringed by a pulse that flies
     outward. It draws in currentColor (the mote is gold). Its size (px) is
     set by ICON_SIZE in config.js. */
  var RING_PING_SVG =
    '<svg viewBox="0 0 58 58">' +
    '<circle class="ping-ring" cx="29" cy="29" r="9" fill="none" stroke="currentColor" stroke-width="2"/>' +
    '<circle cx="29" cy="29" r="5.5" fill="currentColor"/></svg>';
  if (typeof ICON_SIZE === "number" && ICON_SIZE > 0) {
    document.documentElement.style.setProperty("--icon-size", ICON_SIZE + "px");
  }

  ROOM_OBJECTS.forEach(function (obj) {
    /* An object is one or more shapes, each its own hitbox + glow outline.
       Multi-part objects use `shapes: [{hitbox, outline}, ...]`; a plain
       `hitbox`/`outline` is treated as a single shape. */
    var shapes = obj.shapes || [{ hitbox: obj.hitbox, outline: obj.outline }];
    var wraps = [];

    shapes.forEach(function (s) {
      var hit = document.createElement("button");
      hit.className = "hitbox";
      hit.style.left = s.hitbox[0] + "%";
      hit.style.top = s.hitbox[1] + "%";
      hit.style.width = s.hitbox[2] + "%";
      hit.style.height = s.hitbox[3] + "%";
      hit.setAttribute("aria-label", obj.label);
      hit.addEventListener("click", function () { activate(obj); });

      /* Hover (or keyboard focus) on any part lights ALL of the object's
         parts. Focus only when keyboard-driven, so a closing card doesn't
         leave the object lit when focus returns to its hitbox. */
      hit.addEventListener("mouseenter", function () { setHover(obj.id, true); });
      hit.addEventListener("mouseleave", function () { setHover(obj.id, false); });
      hit.addEventListener("focus", function () {
        if (hit.matches(":focus-visible")) setHover(obj.id, true);
      });
      hit.addEventListener("blur", function () { setHover(obj.id, false); });

      /* Two clipped copies: the breath layer (standing pulse/shimmer) and a
         steady hover layer that fades in over it, so hover never snaps. */
      var clip =
        "polygon(" +
        s.outline.map(function (p) { return p[0] + "% " + p[1] + "%"; }).join(", ") +
        ")";
      var wrap = document.createElement("div");
      wrap.className = "glow-wrap";
      /* Each layer = the halo (filter, in css) + an opaque clipped copy. */
      ["glow-breath", "glow-hover"].forEach(function (layerClass) {
        var layer = document.createElement("div");
        layer.className = layerClass;
        var shape = document.createElement("div");
        shape.className = "glow-shape";
        shape.style.clipPath = clip;
        shape.style.backgroundImage = 'url("' + roomSrc + '")';  /* same photo as the room */
        layer.appendChild(shape);
        wrap.appendChild(layer);
      });

      room.appendChild(hit);
      room.appendChild(wrap);
      wraps.push(wrap);
    });

    glowWraps[obj.id] = wraps;
    if (obj.welcome) wraps.forEach(function (w) { w.classList.add("welcome-obj"); });

    /* The beckon mote — anchor (the point) → grow (the envelope) → mote (the
       light). Pointer-events are off (css) so clicks fall to the hitbox. */
    var icon = null;
    if (obj.icon) {
      icon = document.createElement("div");
      icon.className = "icon-anchor";
      icon.style.left = obj.icon[0] + "%";
      icon.style.top = obj.icon[1] + "%";
      var grow = document.createElement("div");
      grow.className = "icon-grow";
      var mote = document.createElement("div");
      mote.className = "icon-mote";
      mote.innerHTML = RING_PING_SVG;
      if (obj.welcome) {
        icon.classList.add("welcome-obj");
      }
      grow.appendChild(mote);
      icon.appendChild(grow);
      room.appendChild(icon);
    }
    iconEls[obj.id] = icon;

    /* The hover title sits above the object itself — at the top-center of the
       union of its hitbox(es), not over the mote (which may sit anywhere). */
    var boxes = shapes.map(function (s) { return s.hitbox; });
    var left = Math.min.apply(null, boxes.map(function (b) { return b[0]; }));
    var right = Math.max.apply(null, boxes.map(function (b) { return b[0] + b[2]; }));
    var top = Math.min.apply(null, boxes.map(function (b) { return b[1]; }));
    var title = document.createElement("div");
    title.className = "obj-title";
    title.textContent = displayName(obj);
    title.style.left = ((left + right) / 2) + "%";
    title.style.top = top + "%";
    if (obj.welcome) title.classList.add("welcome-obj");
    room.appendChild(title);
    titleEls[obj.id] = title;
  });

  /* [2b] ─── THE CHAIR GOES FIRST ──────────────────────────────────────
     Until the welcome is answered, the room is slightly dimmed everywhere
     but the guest chair, the chair's name stays showing, and other objects
     light up only faintly on hover (css, keyed off these two classes):
       welcoming — from load until the welcome is answered
       calm      — the first INTRO_CALM_SECONDS after stepping in: other
                   objects don't react to hover at all (still clickable) */
  var welcomeObj = ROOM_OBJECTS.filter(function (o) { return o.welcome; })[0];
  if (welcomeObj) {
    var wShapes = welcomeObj.shapes || [welcomeObj];
    var wl = Math.min.apply(null, wShapes.map(function (s) { return s.hitbox[0]; }));
    var wr = Math.max.apply(null, wShapes.map(function (s) { return s.hitbox[0] + s.hitbox[2]; }));
    var wt = Math.min.apply(null, wShapes.map(function (s) { return s.hitbox[1]; }));
    var wb = Math.max.apply(null, wShapes.map(function (s) { return s.hitbox[1] + s.hitbox[3]; }));
    var wx = (wl + wr) / 2, wy = (wt + wb) / 2;

    /* The dim: a soft vignette, clear around the chair, darker away from it. */
    var dim = document.createElement("div");
    dim.className = "room-dim";
    var dimCfg = INTRO_DIM[roomTime] || INTRO_DIM.day;
    dim.style.background =
      "radial-gradient(ellipse " + ((wr - wl) * 1.1) + "% " + ((wb - wt) * 1.1) + "% at " +
      wx + "% " + wy + "%, transparent " + (dimCfg.clear * 100) + "%, rgba(12, 8, 4, " +
      dimCfg.strength + ") " + (dimCfg.full * 100) + "%)";
    room.appendChild(dim);

    /* Not in ?edit mode — tracing outlines needs the room at full light. */
    if (!new URLSearchParams(window.location.search).has("edit"))
      room.classList.add("welcoming", "calm");
  }

  /* [3] ─── HIGHLIGHT MODEL ────────────────────────────────────────────
     The room's grammar:
       beckon  — only the welcome chair, until the welcome is answered
       reveal  — pulse twice: "these are for you"
       shimmer — faint standing marker on relevant, not-yet-examined
                 objects; examining one clears it
     Hover/tap always works on everything, regardless of any of this. */

  function setState(id, cls) {
    /* "still" lights the icon only (a frozen marker) — the glow stays off,
       so the object itself doesn't glow. Every other state drives both. */
    var glowCls = (cls === "still") ? null : cls;
    glowWraps[id].forEach(function (w) {
      w.classList.remove("beckon", "reveal", "shimmer");
      if (glowCls) w.classList.add(glowCls);
    });
    setIconState(id, cls, false);
  }

  /* Is this object relevant to the visitor's welcome answer?
     "everyone"-tagged things (the tea, later the blog) shimmer for every
     visitor — including the "just wandering" crowd. Tagged matches only
     apply to visitors who picked a matching answer. */
  function isRelevant(obj, choice) {
    if (!choice) return false;
    var tags = obj.tags || [];            /* no tags = never shimmers */
    if (tags.indexOf("everyone") !== -1) return true;
    if (choice.wander) return false;
    return tags.some(function (t) { return choice.tags.indexOf(t) !== -1; });
  }

  /* The eye toggles this: when on, EVERYTHING clickable carries the gentle
     glow, regardless of relevance or what's been examined. */
  var revealAll = false;

  /* Put every object into its correct resting state. Safe to call
     any time; used after welcome, after examining, after pulses. */
  function applyStandingState() {
    var choice = visitorChoice();
    var seen = visited();
    ROOM_OBJECTS.forEach(function (obj) {
      /* Only the objects meant for this visitor oscillate (glow + breathing
         mote). With the eye on, everything else clickable carries a frozen
         icon and NO glow, so what's for them still stands apart. */
      var forYou = isRelevant(obj, choice) && seen.indexOf(obj.id) === -1;
      if (obj.welcome && !welcomeSeen()) {
        setState(obj.id, "beckon");
      } else if (forYou) {
        setState(obj.id, "shimmer");
      } else if (revealAll) {
        setState(obj.id, "still");
      } else {
        setState(obj.id, null);
      }
    });
  }

  /* Pulse a set of objects twice, then settle into standing state. */
  function pulseThenSettle(ids) {
    ids.forEach(function (id) {
      var wraps = glowWraps[id];
      wraps.forEach(function (w) {
        w.classList.remove("beckon", "reveal", "shimmer");
        void w.offsetWidth;             /* flush, so the animation restarts */
        w.classList.add("reveal");
      });
      setIconState(id, "reveal", true); /* the mote pulses with the glow */
      wraps[0].addEventListener("animationend", function handler() {
        wraps[0].removeEventListener("animationend", handler);
        applyStandingState();
      });
    });
    if (reducedMotion) setTimeout(applyStandingState, 50);
  }

  /* The eye is an on/off switch for the gentle glow on everything clickable,
     not a one-shot flash. */
  function setRevealAll(on) {
    revealAll = on;
    lookAround.classList.toggle("is-on", on);
    lookAround.setAttribute("aria-pressed", on ? "true" : "false");
    applyStandingState();
  }
  lookAround.setAttribute("aria-pressed", "false");
  lookAround.addEventListener("click", function () { setRevealAll(!revealAll); });

  /* [4] ─── EXAMINE CARD ──────────────────────────────────────────────── */

  var lastFocus = null;   /* restore keyboard focus after a card closes */

  /* `expandBlurb` opens the card with the blurb already showing (the
     directory's direct link to it). */
  function openExamine(obj, expandBlurb) {
    lastFocus = document.activeElement;

    examineTitle.textContent = obj.title || obj.label;
    examineText.textContent = obj.flavor || "";

    /* Rebuild this card's link buttons. An empty url is simply not shown.
       embed:true opens the link INSIDE the office (the wrapper); everything
       else opens a new tab. Either way the card closes first, so a later
       "Back to the room" returns to the room, not this popup. */
    examineActions.querySelectorAll(".btn-primary").forEach(function (b) { b.remove(); });

    /* Optional blurb: a first button that swaps the short text for the
       longer one, like About me's "read more". Always starts collapsed. */
    examineText.hidden = false;
    examineBlurb.hidden = true;
    examineBlurb.textContent = "";
    if (obj.blurb) {
      renderParas(examineBlurb, obj.blurb.paragraphs);
      var blurbBtn = document.createElement("button");
      blurbBtn.className = "btn btn-primary";
      blurbBtn.textContent = obj.blurb.label;
      var showBlurb = function () {
        examineText.hidden = true;
        examineBlurb.hidden = false;
        blurbBtn.hidden = true;
        examineBackdrop.querySelector(".card").scrollTop = 0;
      };
      blurbBtn.addEventListener("click", showBlurb);
      examineActions.insertBefore(blurbBtn, examineStay);
      if (expandBlurb) showBlurb();
    }

    (obj.links || []).forEach(function (link) {
      if (!link.url) return;
      var b = document.createElement("button");
      b.className = "btn btn-primary";
      b.textContent = link.label;
      b.addEventListener("click", function () {
        closeModal(examineBackdrop);
        if (link.embed) openWrapper(link.url, obj.title || obj.label);
        else window.open(link.url, "_blank", "noopener");
      });
      examineActions.insertBefore(b, examineStay);
    });

    markVisited(obj.id);
    applyStandingState();               /* examining clears this shimmer */
    examineBackdrop.hidden = false;
    examineStay.focus({ preventScroll: true });   /* it's at the bottom of a long blurb */
    examineBackdrop.querySelector(".card").scrollTop = 0;
  }

  examineStay.addEventListener("click", function () { closeModal(examineBackdrop); });

  /* ─── THE SITE WRAPPER ───────────────────────────────────────────────
     Opens an embed:true link inside the office. The room stays mounted
     underneath; closing the wrapper just hides it and reveals the room
     exactly as it was — never the door, never the examine card (which the
     link click already closed). */
  function openWrapper(url, title) {
    lastFocus = document.activeElement;        /* so we return where we came from */
    wrapperTitle.textContent = title || "";
    wrapperNewtab.href = url;
    wrapperFrame.src = url;
    siteWrapper.hidden = false;
    wrapperBack.focus();
  }
  function closeWrapper() {
    if (siteWrapper.hidden) return;
    siteWrapper.hidden = true;
    wrapperFrame.src = "about:blank";          /* stop the embedded page */
    /* Back to wherever it opened from — a room hotspot, or the directory. */
    if (lastFocus && lastFocus.focus) lastFocus.focus();
    else if (!lookAround.hidden) lookAround.focus();
  }
  wrapperBack.addEventListener("click", closeWrapper);
  /* Clicking the dimmed office around the panel also returns to the room. */
  siteWrapper.addEventListener("click", function (e) {
    if (e.target === siteWrapper) closeWrapper();
  });

  /* [5] ─── WELCOME FLOW ──────────────────────────────────────────────── */

  function openWelcome() {
    lastFocus = document.activeElement;
    welcomeTitle.textContent = WELCOME_INTRO.title;
    welcomeIntro.textContent = WELCOME_INTRO.intro;
    welcomeIntro.hidden = false;
    welcomePrompt.textContent = WELCOME_INTRO.prompt;
    welcomePrompt.hidden = false;
    welcomeResponse.hidden = true;
    welcomeActions.hidden = true;
    welcomeOptions.hidden = false;
    welcomeOptions.innerHTML = "";

    WELCOME_OPTIONS.forEach(function (opt) {
      var b = document.createElement("button");
      b.textContent = opt.text;
      b.addEventListener("click", function () { chooseOption(opt, b); });
      welcomeOptions.appendChild(b);
    });

    /* Coming back to the chair starts the tour over: forget what's been
       visited so everything relevant to the (possibly new) answer
       shimmers again. */
    state.visited = [];
    applyStandingState();

    welcomeBackdrop.hidden = false;
  }

  function chooseOption(opt, btn) {
    /* Keep the menu visible and mark the one they picked. The options stay
       live, so the visitor can change their answer — picking another updates
       the highlight and the response below. */
    Array.prototype.forEach.call(welcomeOptions.children, function (b) {
      var isSel = (b === btn);
      b.classList.toggle("selected", isSel);
      b.setAttribute("aria-pressed", isSel ? "true" : "false");
    });
    welcomeTitle.textContent = WELCOME_INTRO.answered;
    welcomeIntro.hidden = true;
    welcomePrompt.hidden = true;
    welcomeResponse.textContent = opt.response;
    welcomeResponse.hidden = false;
    welcomeActions.hidden = false;
    welcomeDone.focus();

    state.welcomeSeen = true;
    state.choice = { tags: opt.tags, wander: !!opt.wander };
    room.classList.remove("welcoming", "calm");
  }

  /* After the card closes: the chair stops beckoning and the visitor's
     relevant objects take up their standing shimmer straight away — no
     announcing pulse first, so the mote and the glow start their breath
     together and in phase. A wanderer has nothing that shimmers, so they
     still get one gentle pass over everything as their only hint. */
  function settleAfterWelcome() {
    var choice = visitorChoice();
    applyStandingState();
    if (choice && choice.wander) {
      pulseThenSettle(ROOM_OBJECTS
        .filter(function (o) { return !o.welcome; })
        .map(function (o) { return o.id; }));
    }
    calmUntilRelevantSettles();
  }

  /* For a few seconds after the welcome closes, everything NOT relevant to
     the visitor's answer ignores hover (css: #room.calm-after, keyed off the
     .for-you class), so the objects that are for them aren't competing with
     anything. Same idea as the intro calm. A wanderer has no relevant
     objects (they get the all-over pulse instead), so there's nothing to
     protect and nothing is muted. */
  var answerCalmTimer = null;
  function calmUntilRelevantSettles() {
    var choice = visitorChoice();
    var seen = visited();
    var any = false;
    ROOM_OBJECTS.forEach(function (obj) {
      var forYou = !!choice && !choice.wander &&
        isRelevant(obj, choice) && seen.indexOf(obj.id) === -1;
      if (forYou) any = true;
      [].concat(glowWraps[obj.id], iconEls[obj.id], titleEls[obj.id])
        .forEach(function (el) { if (el) el.classList.toggle("for-you", forYou); });
    });
    clearTimeout(answerCalmTimer);
    if (!any) { room.classList.remove("calm-after"); return; }
    room.classList.add("calm-after");
    answerCalmTimer = setTimeout(function () {
      room.classList.remove("calm-after");
    }, ANSWER_CALM_SECONDS * 1000);
  }

  welcomeDone.addEventListener("click", function () {
    closeModal(welcomeBackdrop);
    settleAfterWelcome();
    panToCenter();
  });

  /* Fill the "why AI" card from config (WHY_AI) — same source as the rest
     of the visitor-facing words. */
  function renderWhy() {
    whyEyebrow.textContent = WHY_AI.eyebrow;
    whyTitle.textContent = WHY_AI.title;
    whyClose.textContent = WHY_AI.close;
    whyBody.innerHTML = "";
    WHY_AI.body.forEach(function (para) {
      var p = document.createElement("p");
      p.className = "card-body";
      p.textContent = para;
      whyBody.appendChild(p);
    });
  }
  renderWhy();

  /* The "why AI" footnote button opens a card layered over the welcome. */
  function openWhy() {
    lastFocus = document.activeElement;
    whyBackdrop.hidden = false;
    whyCard.scrollTop = 0;                       /* always open at the top */
    whyClose.focus({ preventScroll: true });     /* …focusing must not scroll it down */
  }
  whyLink.addEventListener("click", openWhy);
  whyClose.addEventListener("click", function () { closeModal(whyBackdrop); });

  /* Render a list of items into a container. A string becomes a .card-body
     paragraph; a nested array becomes a bulleted list (each point a string,
     or { lead, text } for a bold lead-in); { heading } becomes a subheading. */
  function renderParas(container, items) {
    container.innerHTML = "";
    (items || []).forEach(function (item) {
      if (Array.isArray(item)) {
        var ul = document.createElement("ul");
        ul.className = "card-list";
        item.forEach(function (point) {
          var li = document.createElement("li");
          if (typeof point === "string") {
            li.textContent = point;
          } else {
            var lead = document.createElement("strong");
            lead.textContent = point.lead;
            li.appendChild(lead);
            li.appendChild(document.createTextNode(" " + point.text));
          }
          ul.appendChild(li);
        });
        container.appendChild(ul);
      } else if (item && item.heading) {
        var h = document.createElement("h3");
        h.className = "card-subheading";
        h.textContent = item.heading;
        container.appendChild(h);
      } else {
        var p = document.createElement("p");
        p.className = "card-body";
        p.textContent = item;
        container.appendChild(p);
      }
    });
  }

  /* ─── ABOUT ME (the desk chair) ──────────────────────────────────────
     Teaser first; "read more" swaps in the full text. */
  aboutEyebrow.textContent = ABOUT.eyebrow;
  aboutTitle.textContent = ABOUT.title;
  aboutMore.textContent = ABOUT.readMore;
  renderParas(aboutTeaser, ABOUT.teaser);
  renderParas(aboutFull, ABOUT.full);

  function openAbout(obj) {
    lastFocus = document.activeElement;
    markVisited(obj.id);
    applyStandingState();
    aboutFull.hidden = true;            /* always start on the teaser */
    aboutTeaser.hidden = false;
    aboutMore.hidden = false;
    aboutBackdrop.hidden = false;
    aboutCard.scrollTop = 0;
    aboutMore.focus({ preventScroll: true });
  }
  aboutMore.addEventListener("click", function () {
    aboutTeaser.hidden = true;
    aboutFull.hidden = false;
    aboutMore.hidden = true;
    aboutCard.scrollTop = 0;
  });
  aboutClose.addEventListener("click", function () { closeModal(aboutBackdrop); });

  /* ─── FORM POST (contact + guest book) ───────────────────────────────
     AJAX to Formspree so the visitor never leaves the office. */
  function postForm(form, onResult) {
    if (!form.checkValidity()) { form.reportValidity(); return; }
    var submitBtn = form.querySelector("button[type=submit]");
    if (submitBtn) submitBtn.disabled = true;
    fetch(FORMSPREE_ENDPOINT, {
      method: "POST",
      body: new FormData(form),
      headers: { "Accept": "application/json" }
    }).then(function (res) {
      if (submitBtn) submitBtn.disabled = false;
      onResult(res.ok);
    }).catch(function () {
      if (submitBtn) submitBtn.disabled = false;
      onResult(false);
    });
  }
  var SEND_ERROR =
    "Something went wrong sending that — please try again in a moment.";

  /* ─── CONTACT (the pencil holder) ─────────────────────────────────────── */
  contactEyebrow.textContent = CONTACT.eyebrow;
  contactTitle.textContent = CONTACT.title;
  contactIntro.textContent = CONTACT.intro;
  contactSubmit.textContent = CONTACT.submit;

  function openContact(obj) {
    lastFocus = document.activeElement;
    markVisited(obj.id);
    applyStandingState();
    contactForm.reset();
    contactForm.hidden = false;
    contactStatus.hidden = true;
    contactStatus.classList.remove("is-error");
    contactDoneActions.hidden = true;
    contactBackdrop.hidden = false;
    contactForm.querySelector("input[name=name]").focus({ preventScroll: true });
  }
  contactForm.addEventListener("submit", function (e) {
    e.preventDefault();
    postForm(contactForm, function (ok) {
      contactStatus.hidden = false;
      if (ok) {
        contactForm.hidden = true;
        contactStatus.textContent = CONTACT.success;
        contactStatus.classList.remove("is-error");
        contactDoneActions.hidden = false;     /* a way back to the room */
      } else {
        contactStatus.textContent = SEND_ERROR;
        contactStatus.classList.add("is-error");
      }
    });
  });
  contactClose.addEventListener("click", function () { closeModal(contactBackdrop); });
  contactDoneClose.addEventListener("click", function () { closeModal(contactBackdrop); });

  /* ─── GUEST BOOK (the books) ──────────────────────────────────────────── */
  guestbookEyebrow.textContent = GUESTBOOK.eyebrow;
  guestbookTitle.textContent = GUESTBOOK.title;
  guestbookSignOpen.textContent = GUESTBOOK.signLabel;
  guestbookSubmit.textContent = GUESTBOOK.submit;
  guestbookPrompt.textContent = GUESTBOOK.prompt;

  function renderGuestbookEntries() {
    guestbookEntries.innerHTML = "";
    var entries = GUESTBOOK.entries || [];
    if (!entries.length) {
      var empty = document.createElement("p");
      empty.className = "gb-empty";
      empty.textContent = "No entries yet — yours could be the first.";
      guestbookEntries.appendChild(empty);
      return;
    }
    entries.forEach(function (entry) {
      var wrap = document.createElement("div");
      wrap.className = "gb-entry";
      var note = document.createElement("p");
      note.className = "gb-note";
      note.textContent = "“" + (entry.note || "") + "”";
      wrap.appendChild(note);
      var by = document.createElement("p");
      by.className = "gb-by";
      var name = entry.name || "Anonymous";
      if (entry.link && /^https?:\/\//i.test(entry.link)) {
        by.appendChild(document.createTextNode("— "));
        var a = document.createElement("a");
        a.href = entry.link;
        a.target = "_blank";
        a.rel = "noopener";
        a.textContent = name;
        by.appendChild(a);
      } else {
        by.textContent = "— " + name;
      }
      if (entry.date) {
        var date = document.createElement("span");
        date.className = "gb-date";
        date.textContent = " · " + entry.date;
        by.appendChild(date);
      }
      wrap.appendChild(by);
      guestbookEntries.appendChild(wrap);
    });
  }
  renderGuestbookEntries();

  function showGuestbookList() {
    guestbookSignView.hidden = true;
    guestbookThanks.hidden = true;
    guestbookDoneActions.hidden = true;
    guestbookListView.hidden = false;
    guestbookCard.scrollTop = 0;
  }
  function openGuestbook(obj) {
    lastFocus = document.activeElement;
    markVisited(obj.id);
    applyStandingState();
    guestbookSignView.reset();
    guestbookThanks.classList.remove("is-error");
    showGuestbookList();
    guestbookBackdrop.hidden = false;
    guestbookSignOpen.focus({ preventScroll: true });
  }
  guestbookSignOpen.addEventListener("click", function () {
    guestbookListView.hidden = true;
    guestbookThanks.hidden = true;
    guestbookSignView.hidden = false;
    guestbookCard.scrollTop = 0;
    guestbookSignView.querySelector("input[name=name]").focus({ preventScroll: true });
  });
  guestbookBack.addEventListener("click", showGuestbookList);
  guestbookSignView.addEventListener("submit", function (e) {
    e.preventDefault();
    postForm(guestbookSignView, function (ok) {
      guestbookThanks.hidden = false;
      if (ok) {
        guestbookSignView.hidden = true;
        guestbookListView.hidden = true;
        guestbookThanks.textContent = GUESTBOOK.thanks;
        guestbookThanks.classList.remove("is-error");
        guestbookDoneActions.hidden = false;       /* a way back to the room */
        guestbookCard.scrollTop = 0;
      } else {
        guestbookThanks.textContent = SEND_ERROR;   /* shown below the form */
        guestbookThanks.classList.add("is-error");
      }
    });
  });
  guestbookClose.addEventListener("click", function () { closeModal(guestbookBackdrop); });
  guestbookDoneClose.addEventListener("click", function () { closeModal(guestbookBackdrop); });

  /* ─── DIRECTORY (the plain-list index / hub) ─────────────────────────
     Built from DIRECTORY.order (your chosen order), then any non-welcome
     object you didn't list, so nothing goes missing. Each row shows the
     object's title and its link(s): external links open out, in-room ones
     (about / contact / guest book) open their panel OVER the directory and
     return here on close. */
  function directoryObjects() {
    /* Non-welcome objects, sorted by each object's `order` number. Objects
       without an `order` fall to the end, keeping their ROOM_OBJECTS order. */
    return ROOM_OBJECTS
      .filter(function (o) { return !o.welcome; })
      .map(function (o, i) {
        return { o: o, i: i, k: (typeof o.order === "number" ? o.order : Infinity) };
      })
      .sort(function (a, b) { return (a.k - b.k) || (a.i - b.i); })
      .map(function (x) { return x.o; });
  }

  function makeDirLink(label, arrow, onClick, href) {
    var el;
    if (href) {                         /* a real navigation → a real <a> */
      el = document.createElement("a");
      el.href = href;
      el.target = "_blank";
      el.rel = "noopener";
    } else {
      el = document.createElement("button");
      el.type = "button";
      el.addEventListener("click", onClick);
    }
    el.className = "dir-link";
    el.textContent = label + " " + arrow;
    return el;
  }

  /* Which category heading an object lives under: the first category whose
     `id` is one of the object's tags, else the last (catch-all) category —
     that's where the untagged room-keeping items (about, contact, guest
     book, the tea) land. */
  function objCategory(obj) {
    var cats = DIRECTORY.categories || [];
    for (var i = 0; i < cats.length; i++) {
      if (obj.tags && obj.tags.indexOf(cats[i].id) !== -1) return cats[i].id;
    }
    return cats.length ? cats[cats.length - 1].id : null;
  }

  function buildRow(obj) {
    var row = document.createElement("div");
    row.className = "dir-row";
    var name = document.createElement("span");
    name.className = "dir-name";
    name.textContent =
      obj.about ? "About me" :
      obj.contact ? "Contact" :
      obj.guestbook ? "Guest book" :
      (obj.title || obj.label);
    row.appendChild(name);

    /* Links sit together on the right. With more than one, they stack into
       a column, one per line (.dir-links-stacked). */
    var links = document.createElement("span");
    links.className = "dir-links";
    row.appendChild(links);

    if (obj.blurb) {
      links.appendChild(makeDirLink(obj.blurb.label, "→",
        function () { openExamine(obj, true); }));
    }

    if (obj.links && obj.links.length) {
      obj.links.forEach(function (link) {
        if (!link.url) return;
        if (link.embed) {
          links.appendChild(makeDirLink(link.label, "→", function () {
            openWrapper(link.url, obj.title || obj.label);
          }));
        } else {
          links.appendChild(makeDirLink(link.label, "↗", null, link.url));
        }
      });
    } else if (obj.about) {
      links.appendChild(makeDirLink(ABOUT.readMore || "Read about me", "→",
        function () { openAbout(obj); }));
    } else if (obj.contact) {
      links.appendChild(makeDirLink("Get in touch", "→",
        function () { openContact(obj); }));
    } else if (obj.guestbook) {
      links.appendChild(makeDirLink(GUESTBOOK.signLabel || "Sign the guest book", "→",
        function () { openGuestbook(obj); }));
    }
    if (links.children.length > 1) links.classList.add("dir-links-stacked");
    return row;
  }

  function renderDirectory() {
    directoryEyebrow.textContent = DIRECTORY.eyebrow;
    directoryTitle.textContent = DIRECTORY.title;
    directoryIntro.textContent = DIRECTORY.intro;
    directoryList.innerHTML = "";

    /* Objects stay in their `order` sort within each group. Walk the
       categories in config order and emit a heading only for the non-empty
       ones, so an empty category (e.g. Creative, for now) simply vanishes. */
    var objs = directoryObjects();
    (DIRECTORY.categories || []).forEach(function (cat) {
      var inCat = objs.filter(function (o) { return objCategory(o) === cat.id; });
      if (!inCat.length) return;
      var heading = document.createElement("h3");
      heading.className = "dir-cat";
      heading.textContent = cat.label;
      directoryList.appendChild(heading);
      inCat.forEach(function (obj) { directoryList.appendChild(buildRow(obj)); });
    });
  }
  renderDirectory();

  function openDirectory() {
    lastFocus = document.activeElement;
    directoryBackdrop.hidden = false;
    directoryBackdrop.querySelector(".card").scrollTop = 0;
    var first = directoryList.querySelector(".dir-link");
    (first || directoryClose).focus({ preventScroll: true });
  }
  directoryOpen.addEventListener("click", openDirectory);
  directoryClose.addEventListener("click", function () { closeModal(directoryBackdrop); });

  /* [6] ─── MODAL PLUMBING ────────────────────────────────────────────── */

  function closeModal(backdrop) {
    backdrop.hidden = true;
    /* preventScroll: the focus target is a room hitbox, which can sit
       off past the visible edge (e.g. the guest chair once the pan hint
       has drifted). Without this, focusing it yanks the room's scroll
       natively, fighting whatever pan is about to run (e.g. panToCenter). */
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }

  /* Click outside a card closes it (and still settles the welcome
     if an answer was chosen). */
  [examineBackdrop, welcomeBackdrop, whyBackdrop,
   aboutBackdrop, contactBackdrop, guestbookBackdrop, directoryBackdrop].forEach(function (bd) {
    bd.addEventListener("click", function (e) {
      if (e.target !== bd) return;
      var choseWelcome =
        bd === welcomeBackdrop && welcomeSeen() && !welcomeActions.hidden;
      closeModal(bd);
      if (choseWelcome) settleAfterWelcome();
    });
  });

  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    /* The wrapper sits above everything, so it closes first. */
    if (!siteWrapper.hidden) closeWrapper();
    /* The why card layers over the welcome, so it closes next. */
    else if (!whyBackdrop.hidden) closeModal(whyBackdrop);
    else if (!examineBackdrop.hidden) closeModal(examineBackdrop);
    else if (!aboutBackdrop.hidden) closeModal(aboutBackdrop);
    else if (!contactBackdrop.hidden) closeModal(contactBackdrop);
    else if (!guestbookBackdrop.hidden) closeModal(guestbookBackdrop);
    else if (!directoryBackdrop.hidden) closeModal(directoryBackdrop);
    else if (!welcomeBackdrop.hidden) {
      var chose = welcomeSeen() && !welcomeActions.hidden;
      closeModal(welcomeBackdrop);
      if (chose) settleAfterWelcome();
    }
  });

  /* [7] ─── ROOM LAYOUT & PANNING ─────────────────────────────────────── */

  /* The resting view is the room's layout size, which is cover × the
     --enter-zoom token (set in css). To begin the step-in exactly at
     cover (filling the screen, no black bars), we start the room scaled
     DOWN by 1/enter-zoom, then animate the transform back to 1. */
  function enterZoom() {
    var v = getComputedStyle(document.documentElement)
              .getPropertyValue("--enter-zoom");
    var n = parseFloat(v);
    return (n && n > 0) ? n : 1.06;
  }

  function centerScroll(offsetX) {
    viewport.scrollLeft =
      (room.offsetWidth - viewport.clientWidth) / 2 + (offsetX || 0);
    viewport.scrollTop =
      (room.offsetHeight - viewport.clientHeight) / 2;
  }

  /* Where the pan hint glides TO: centered on the guest chair, clamped so
     it never scrolls past 14% into the photo from the left (leaving a
     little breathing room at the edge, rather than pressing right up
     against it) and never past true center, in case the chair's icon
     ever moves right of it. */
  function driftTarget() {
    var center = (room.offsetWidth - viewport.clientWidth) / 2;
    var minScroll = room.offsetWidth * 0.14;
    var chair = ROOM_OBJECTS.filter(function (o) {
      return o.id === "guest-chair";
    })[0];
    if (!chair || !chair.icon) return center;
    var chairScroll = (chair.icon[0] / 100) * room.offsetWidth
                       - viewport.clientWidth / 2;
    return Math.min(center, Math.max(minScroll, chairScroll));
  }

  /* Glide the room horizontally to a target scrollLeft — an ease-in-out
     that's gentle at both ends. Shared by the chair-hunting pan hint and
     the pan-back-to-center after the welcome menu. Reduced motion snaps
     straight there instead of animating; already-close targets are a
     no-op, so callers can invoke this freely without checking first. */
  function panTo(target, duration) {
    var from = viewport.scrollLeft;
    if (Math.abs(target - from) < 8) return;
    if (reducedMotion) { viewport.scrollLeft = target; return; }
    var start = null;
    function step(ts) {
      if (!start) start = ts;
      var t = Math.min((ts - start) / duration, 1);
      var eased = t < 0.5
        ? 4 * t * t * t
        : 1 - Math.pow(-2 * t + 2, 3) / 2;
      viewport.scrollLeft = from + (target - from) * eased;
      if (t < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  /* The pan hint: the room is first revealed at true center (set while it's
     still hidden behind the door, so there's no snap), and this glides it
     from the middle toward the left, settling on the guest chair — one
     continuous motion that quietly says "this view moves". Animates FROM
     the current position; it never teleports first, which is what used to
     cause a jolt at the end of the step-in. */
  function driftToChair() {
    panTo(driftTarget(), 3200);   /* slow, unhurried glide */
  }

  /* Where the room settles after the welcome menu closes: centered between
     the leftmost and rightmost objects that are "for you" — the same
     relevance isRelevant() uses to decide what shimmers, so a visitor who
     picked "accompaniment" (only the couch) gets carried all the way to
     the couch, not just partway there. One relevant object centers on
     itself; a wanderer (nothing tagged for them) falls back to true
     center. Clamped to the room's actual scrollable range — same rule as
     any other pan, we simply can't scroll past either edge. */
  function objectsSpanTarget() {
    var choice = visitorChoice();
    var xs = ROOM_OBJECTS
      .filter(function (o) { return o.icon && isRelevant(o, choice); })
      .map(function (o) { return o.icon[0]; });
    var center = (room.offsetWidth - viewport.clientWidth) / 2;
    if (!xs.length) return center;
    var midPercent = (Math.min.apply(null, xs) + Math.max.apply(null, xs)) / 2;
    var target = (midPercent / 100) * room.offsetWidth - viewport.clientWidth / 2;
    var max = room.offsetWidth - viewport.clientWidth;
    return Math.min(max, Math.max(0, target));
  }

  /* After the welcome menu closes, glide there — the guest chair's job
     (giving the visitor something to land on) is done, and this is the
     neutral resting view for looking around the rest of the room. */
  function panToCenter() {
    panTo(objectsSpanTarget(), 2200);
  }

  /* Drag-to-pan with the mouse — horizontal only; the vertical axis stays
     locked at center (see #viewport.inside), so you can't drag to the
     photo's top or bottom edge. Touch devices pan horizontally natively. */
  var dragging = false, sx = 0, sl = 0;
  viewport.addEventListener("mousedown", function (e) {
    if (e.target.closest(".hitbox") || e.target.closest(".card")) return;
    dragging = true;
    sx = e.clientX;
    sl = viewport.scrollLeft;
    fadePanHints();
  });
  window.addEventListener("mousemove", function (e) {
    if (!dragging) return;
    viewport.scrollLeft = sl - (e.clientX - sx);
  });
  window.addEventListener("mouseup", function () { dragging = false; });

  /* Touch panning is native (the viewport just scrolls), so there's no drag
     handler to hook — but the pan hint still needs to fade once the visitor
     has found it. */
  viewport.addEventListener("touchstart", function (e) {
    if (e.target.closest(".hitbox") || e.target.closest(".card")) return;
    fadePanHints();
  }, { passive: true });

  /* The pan hint arrows (narrow screens only, see css) — a nudge that fades
     the moment the visitor pans for themselves, and independently hides
     whichever side has nowhere further to pan (no point hinting at a dead
     end). Runs on every scroll, whether from a drag, native touch scroll,
     or one of our own panTo() animations — all of them fire real "scroll"
     events since #viewport is a genuinely scrollable element. */
  var panHintLeft = document.getElementById("pan-hint-left");
  var panHintRight = document.getElementById("pan-hint-right");
  var panHintsDismissed = false;

  function updatePanHints() {
    var max = room.offsetWidth - viewport.clientWidth;
    panHintLeft.classList.toggle("pan-hint-faded", viewport.scrollLeft <= 1);
    panHintRight.classList.toggle("pan-hint-faded", viewport.scrollLeft >= max - 1);
    panHintLeft.classList.toggle("pan-hint-quiet", panHintsDismissed);
    panHintRight.classList.toggle("pan-hint-quiet", panHintsDismissed);
  }
  viewport.addEventListener("scroll", updatePanHints, { passive: true });

  /* Once the visitor has found panning (by dragging, swiping or tapping an
     arrow) the arrows stop breathing and settle to a quiet resting state. */
  function fadePanHints() {
    panHintsDismissed = true;
    updatePanHints();
  }

  /* Tapping an arrow glides the room most of a screen's width that way. */
  function tapPan(dir) {
    fadePanHints();
    var max = room.offsetWidth - viewport.clientWidth;
    var target = viewport.scrollLeft + dir * viewport.clientWidth * 0.6;
    panTo(Math.min(max, Math.max(0, target)), 700);
  }
  panHintLeft.addEventListener("click", function () { tapPan(-1); });
  panHintRight.addEventListener("click", function () { tapPan(1); });

  /* [8] ─── THE DOOR ──────────────────────────────────────────────────
     Sequence:  idle (slow one-way push toward the door)
              → click: walk up until the frame leaves the screen,
                       nameplate gliding to center
              → the door swings INWARD on its left hinge, revealing
                       the lit room behind it (the dark backdrop is on
                       the swinging layer, so it leaves with the door)
              → the room steps forward from full view to full size
              → drifts to center. Done.                               */

  var doorPhase = "idle";   /* idle | approaching | opening | done */

  /* Size and place the hallway image to cover the screen, with the
     nameplate around 40% down. (The nameplate itself is positioned in
     CSS, as a % of this image.) Returns the measurements the walk-up
     math needs. */
  function layoutDoor() {
    var vw = doorOverlay.clientWidth, vh = doorOverlay.clientHeight;
    var w = Math.max(vw, vh * DOOR.aspect);
    var h = w / DOOR.aspect;
    var left = (vw - w) / 2;
    var top = vh * 0.40 - (DOOR.plate.cy / 100) * h;
    top = Math.min(0, Math.max(vh - h, top));   /* never show past edges */
    doorPos.style.left = left + "px";
    doorPos.style.top = top + "px";
    doorPos.style.width = w + "px";
    doorPos.style.height = h + "px";
    doorPos.style.transformOrigin = DOOR.plate.cx + "% " + DOOR.plate.cy + "%";

    /* The approach nameplate, painted on the full image so it's visible as
       you walk up (it rides the zoom). The swinging leaf gets its own
       matching plate at open time. */
    doorPlate.style.left = DOOR.plate.cx + "%";
    doorPlate.style.top = DOOR.plate.cy + "%";
    doorPlate.style.fontSize = (w * 0.024) + "px";

    return { vw: vw, vh: vh, w: w, h: h, left: left, top: top };
  }

  /* Build the swinging leaf from wherever the door image is ON SCREEN right
     now (after the walk-up zoom). The leaf is a top-level panel — not inside
     the zoomed/translated #door-zoom — so its 3D isn't flattened by a parent
     transform. We crop its background to exactly the door leaf and drop a
     matching nameplate on it, so it's pixel-identical to what's underneath
     the instant we swap and swing. */
  function openLeaf() {
    var r = doorImg.getBoundingClientRect();   /* full image, on screen, post-zoom */
    var L = DOOR.leaf;
    var lx = r.left + (L.x1 / 100) * r.width;
    var ly = r.top  + (L.y1 / 100) * r.height;
    var lw = ((L.x2 - L.x1) / 100) * r.width;
    var lh = ((L.y2 - L.y1) / 100) * r.height;

    doorLeaf.style.left = lx + "px";
    doorLeaf.style.top = ly + "px";
    doorLeaf.style.width = lw + "px";
    doorLeaf.style.height = lh + "px";
    doorLeaf.style.backgroundImage = "url('assets/door.jpg')";
    doorLeaf.style.backgroundSize = r.width + "px " + r.height + "px";
    doorLeaf.style.backgroundPosition =
      (-(L.x1 / 100) * r.width) + "px " + (-(L.y1 / 100) * r.height) + "px";

    /* Matching plate, positioned by where it sits inside the leaf box. */
    doorLeafPlate.style.left =
      ((DOOR.plate.cx - L.x1) / (L.x2 - L.x1) * 100) + "%";
    doorLeafPlate.style.top =
      ((DOOR.plate.cy - L.y1) / (L.y2 - L.y1) * 100) + "%";
    doorLeafPlate.style.fontSize = (r.width * 0.024) + "px";

    doorLeaf.hidden = false;
    /* force layout so the swap + animation start cleanly */
    void doorLeaf.offsetWidth;
    doorOverlay.classList.add("opening");   /* hide #door-zoom, reveal room */
    doorLeaf.classList.add("swing");
  }

  /* The walk-up: scale about the nameplate until the door slab covers
     the whole screen, while translating the nameplate to screen center. */
  function approachDoor() {
    var m = layoutDoor();
    var leafW = ((DOOR.leaf.x2 - DOOR.leaf.x1) / 100) * m.w;
    var leafH = ((DOOR.leaf.y2 - DOOR.leaf.y1) / 100) * m.h;
    /* Where the plate sits inside the leaf (as fractions) */
    var fx = (DOOR.plate.cx - DOOR.leaf.x1) / (DOOR.leaf.x2 - DOOR.leaf.x1);
    var fy = (DOOR.plate.cy - DOOR.leaf.y1) / (DOOR.leaf.y2 - DOOR.leaf.y1);
    /* Smallest scale at which the leaf fills the screen with the plate
       pinned at (50% width, 42% height), plus a small safety margin. */
    var s = Math.max(
      (0.50 * m.vw) / (fx * leafW),
      (0.50 * m.vw) / ((1 - fx) * leafW),
      (0.42 * m.vh) / (fy * leafH),
      (0.58 * m.vh) / ((1 - fy) * leafH)
    ) * 1.02;

    /* Freeze the idle drift where it currently is, then take over. */
    var drift = getComputedStyle(doorPos).transform;
    doorPos.classList.remove("drifting");
    doorPos.style.transform = drift === "none" ? "" : drift;

    var plateX = m.left + (DOOR.plate.cx / 100) * m.w;
    var plateY = m.top + (DOOR.plate.cy / 100) * m.h;
    doorZoom.style.transformOrigin = plateX + "px " + plateY + "px";
    doorZoom.style.transform =
      "translate(" + (0.50 * m.vw - plateX) + "px, " +
                     (0.42 * m.vh - plateY) + "px) scale(" + s + ")";
  }

  /* The room waits behind the door already filling the screen (cover),
     centered. */
  function prepareRoomBehindDoor() {
    /* Reveal the room dead center — the step-in holds it there and
       driftToChair glides it left from here, toward the guest chair. */
    centerScroll(0);
    if (!reducedMotion)
      room.style.transform = "scale(" + (1 / enterZoom()) + ")";
  }

  /* Stepping forward: from cover (fills the page) to the resting view
     (a little tighter) — one gentle push in, no pulse. */
  function stepIntoRoom() {
    viewport.classList.add("inside");
    if (reducedMotion) {
      room.style.transform = "";          /* rest at the enter-zoom view */
      centerScroll(0);
      finishEntry();
      return;
    }
    room.classList.add("stepping");
    room.style.transform = "scale(1)";    /* layout already includes the zoom */
    room.addEventListener("transitionend", function handler() {
      room.removeEventListener("transitionend", handler);
      room.classList.remove("stepping");
      room.style.transform = "";
      driftToChair();
      finishEntry();
    });
  }

  function finishEntry() {
    viewport.removeAttribute("inert");   /* the room is interactive now */
    lookAround.hidden = false;
    directoryOpen.hidden = false;
    requestAnimationFrame(function () {
      lookAround.classList.add("shown");
      directoryOpen.classList.add("shown");
    });
    lookAround.focus();                  /* move focus off the (hidden) door */
    setTimeout(function () { room.classList.remove("calm"); }, INTRO_CALM_SECONDS * 1000);
  }

  function beginEntrance() {
    if (doorPhase !== "idle") return;
    doorPhase = "approaching";
    doorOverlay.classList.add("approaching");
    prepareRoomBehindDoor();

    if (reducedMotion) {
      doorPhase = "opening";
      openLeaf();
      doorLeaf.addEventListener("animationend", function () {
        doorOverlay.hidden = true;
        doorPhase = "done";
        stepIntoRoom();
      });
      return;
    }

    approachDoor();
    doorZoom.addEventListener("transitionend", function handler() {
      doorZoom.removeEventListener("transitionend", handler);
      setTimeout(function () {            /* a beat at the threshold */
        doorPhase = "opening";
        openLeaf();                       /* lift the leaf out and swing it */
        setTimeout(stepIntoRoom, 340);    /* step into the room mid-swing */
        doorLeaf.addEventListener("animationend", function () {
          doorOverlay.hidden = true;
          doorPhase = "done";
        });
      }, 200);
    });
  }

  doorOverlay.addEventListener("click", beginEntrance);
  doorOverlay.addEventListener("keydown", function (e) {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); beginEntrance(); }
  });

  /* [9] ─── BOOT ──────────────────────────────────────────────────────── */

  function skipDoor() {
    doorOverlay.hidden = true;
    doorPhase = "done";
    viewport.classList.add("inside");
    centerScroll(0);
    lookAround.hidden = false;
    lookAround.classList.add("shown");
  }

  function boot() {
    if (EDIT_MODE) {
      skipDoor();                  /* editor needs the room, not the door */
      lookAround.hidden = true;
      return;                      /* no beckon/shimmer glow while tracing */
    }
    applyStandingState();
    layoutDoor();                  /* the door greets every visit */
    centerScroll(0);
    /* The room sits behind the door: make it non-interactive so a keyboard
       visitor can't tab to (or activate) hotspots through the closed door,
       and focus the door so Enter/Space opens it on arrival. */
    viewport.setAttribute("inert", "");
    doorOverlay.focus();
  }

  window.addEventListener("resize", function () {
    if (doorPhase === "idle") layoutDoor();
    if (doorPhase === "done") centerScroll(0);
  });

  if (roomImg.complete) boot();
  else roomImg.addEventListener("load", boot);
})();
