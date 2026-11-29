/* ==========================================================================
   MUHAMMAD ABDULLAH — PORTFOLIO & CV VANILLA JS (LOADS portfolio-data.json)
   ========================================================================== */

const FALLBACK_DATA = {
  profile: {
    name: "Muhammad Abdullah",
    status: "AI AUTOMATION — INTERNSHIPS & WORK",
    identityLine: "Muhammad Abdullah — Developer, Software Builder & AI Automation Focus",
    photoPath: "assets/profile.jpg",
    cvPage: "cv.html",
    cvFile: "Muhammad-Abdullah-CV.pdf",
    githubUsername: "muhammadabdullah5052005-hu",
    githubProfileUrl: "https://github.com/muhammadabdullah5052005-hu",
    githubReposUrl: "https://github.com/muhammadabdullah5052005-hu?tab=repositories",
    phoneDisplay: "+92 344 8880854",
    phoneHref: "tel:+923448880854",
    email: "muhammadabdullah5052005@gmail.com"
  },
  about: {
    specs: [
      { label: "Name", value: "Muhammad Abdullah" },
      { label: "Primary Direction", value: "AI Automation & Intelligent Workflows" },
      { label: "Opportunity Focus", value: "AI Automation Internships, Roles & Work" },
      { label: "Software Base", "value": "Android, Web & Application Development" }
    ]
  },
  projects: [
    {
      id: "blood-app",
      number: "PROJECT 01",
      category: "Android Application",
      theme: "emerald",
      ratioClass: "phone-ratio",
      imagePath: "assets/blood-app.png",
      imageAlt: "Blood App Android application interface",
      title: "Blood App",
      description: "Android blood donation application supporting donor registration, donor discovery, blood requests, donor availability, and donation request workflows.",
      features: [
        "Authentication", "Donor registration", "Blood groups", "Donor search",
        "Blood requests", "Donor availability", "Donor information", "Request history",
        "Firebase Realtime Database"
      ],
      technologies: ["Kotlin", "Android Studio", "XML", "Firebase Realtime Database"],
      repoUrl: "REPLACE_BLOOD_APP_REPO_URL"
    },
    {
      id: "jarvis-ai",
      number: "PROJECT 02",
      category: "AI Assistant / Intelligent Interface",
      theme: "cyan",
      ratioClass: "hud-ratio",
      imagePath: "assets/jarvis.png",
      imageAlt: "JARVIS AI Assistant interface",
      title: "JARVIS AI Assistant",
      description: "Assistant-inspired project exploring AI interaction, voice experiences, assistant interfaces, and intelligent task handling.",
      features: ["Assistant interface flow", "Voice & command interaction", "Intelligent response handling", "Task execution structure"],
      technologies: ["Assistant Logic", "Voice Interaction", "Interface Design"],
      repoUrl: "REPLACE_JARVIS_REPO_URL"
    },
    {
      id: "weather-app",
      number: "PROJECT 03",
      category: "Application Development",
      theme: "sky",
      ratioClass: "weather-ratio",
      imagePath: "assets/weather-app.png",
      imageAlt: "Weather App interface",
      title: "Weather App",
      description: "Weather application focused on presenting weather information through a clear interface and practical application functionality.",
      features: ["Weather condition presentation", "Clean application layout", "Structured state display", "Responsive screen adaptation"],
      technologies: ["Application UI", "Data Display", "Client Logic"],
      repoUrl: "REPLACE_WEATHER_APP_REPO_URL"
    }
  ],
  automation: {
    stages: [
      { code: "STAGE 01 // TRIGGER", title: "Trigger", short: "Starts flow from an event or input signal.", detail: "An incoming event, schedule, or data change initiates the workflow and passes structured input data forward." },
      { code: "STAGE 02 // PROCESS", title: "Process", short: "Applies rules, filters, and data formatting.", detail: "Incoming records are checked, structured, and routed according to clear logical conditions before model involvement." },
      { code: "STAGE 03 // AI", title: "AI", short: "Analyzes context or generates structured output.", detail: "AI reasoning interprets context, classifies information, or drafts responses to support the workflow." },
      { code: "STAGE 04 // ACTION", title: "Action", short: "Updates tools, records, or downstream apps.", detail: "Processed outputs trigger concrete actions across connected tools, storage, or notifications." }
    ],
    focusAreas: [
      { num: "01", title: "Workflow Design", desc: "Structuring clear step-by-step paths from input event to final outcome." },
      { num: "02", "title": "AI Integration", desc: "Connecting AI models into practical software and data pipelines." },
      { num: "03", "title": "System Connections", desc: "Linking separate apps, services, and data sources so information moves smoothly." },
      { num: "04", "title": "Automation Logic", desc: "Building conditional branching, validation, and predictable execution rules." },
      { num: "05", "title": "Intelligent Agents", desc: "Exploring multi-step agent patterns that combine reasoning with tool actions." }
    ]
  },
  skills: [
    { category: "Software Development", featured: false, items: ["Kotlin", "HTML5", "CSS3", "JavaScript"] },
    { category: "Android Development", featured: false, items: ["Android Studio", "XML layouts", "Firebase Realtime Database"] },
    { category: "AI & Automation Focus", featured: true, items: ["AI Automation", "Workflow Design", "AI Integration", "Automation Logic", "AI Agents", "Connected Systems"] },
    { category: "Tools", featured: false, items: ["Git", "GitHub", "VS Code", "Android Studio"] }
  ],
  journey: [
    { tag: "STAGE 01", current: false, title: "Software Foundations", desc: "Built core programming logic and structured interfaces across HTML5, CSS3, JavaScript, and Kotlin." },
    { tag: "STAGE 02", current: false, title: "Android & Firebase Applications", desc: "Developed Android apps using Android Studio, XML layouts, and Firebase Realtime Database for live data and donor workflows." },
    { tag: "STAGE 03", current: false, title: "Assistant & Interface Concepts", desc: "Explored intelligent assistant interactions, voice concepts, and task-oriented interface behavior." },
    { tag: "CURRENT DIRECTION", current: true, title: "Workflow Logic & AI Automation", desc: "Focusing on AI Automation, connected tools, data flow, and trigger-based systems for internships, roles, and practical work." }
  ]
};

async function loadPortfolioData() {
  try {
    const res = await fetch("portfolio-data.json", { cache: "no-store" });
    if (!res.ok) return FALLBACK_DATA;
    return await res.json();
  } catch (_) {
    return FALLBACK_DATA;
  }
}

function showToast(message) {
  const toast = document.getElementById("copyToast");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("visible");
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => toast.classList.remove("visible"), 2200);
}

function copyText(text, label) {
  if (!text) return;
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(() => showToast(`Copied ${label}`));
  } else {
    const area = document.createElement("textarea");
    area.value = text;
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    document.body.removeChild(area);
    showToast(`Copied ${label}`);
  }
}

function renderAboutSpecs(specs) {
  const container = document.getElementById("aboutSpecs");
  if (!container) return;
  container.innerHTML = specs.map((s) => `
    <div class="spec-item">
      <dt>${s.label}</dt>
      <dd>${s.value}</dd>
    </div>
  `).join("");
}

function renderFallbackGraphic(theme) {
  if (theme === "emerald") {
    return `
      <div class="shot-fallback fb-emerald">
        <span class="fb-tag">DONOR &amp; REQUEST FLOW</span>
        <div class="fb-item"><strong>Donor Availability</strong><span>Firebase Realtime Sync</span></div>
        <div class="fb-item"><strong>Blood Search &amp; History</strong><span>Blood Groups &amp; Auth</span></div>
      </div>
    `;
  }
  if (theme === "cyan") {
    return `
      <div class="shot-fallback fb-cyan">
        <div class="hud-ring"><div class="hud-core"></div></div>
        <span class="fb-tag">ASSISTANT INTERFACE</span>
      </div>
    `;
  }
  return `
    <div class="shot-fallback fb-sky">
      <span class="fb-tag">WEATHER APPLICATION</span>
      <div class="sky-disk"></div>
      <div class="fb-item"><strong>Condition View</strong><span>Structured Application UI</span></div>
    </div>
  `;
}

function renderProjects(projects, profile) {
  const container = document.getElementById("projectsContainer");
  if (!container) return;

  container.innerHTML = projects.map((p) => {
    const hasCustomRepo = p.repoUrl && !p.repoUrl.startsWith("REPLACE_");
    const repoHref = hasCustomRepo ? p.repoUrl : profile.githubProfileUrl;
    const repoNote = hasCustomRepo ? "" : ` <span class="code-line muted">(set repoUrl in JSON)</span>`;

    return `
      <article class="project-row reveal" data-theme="${p.theme}">
        <div class="project-media">
          <div class="shot-box ${p.ratioClass}">
            <img
              src="${p.imagePath}"
              alt="${p.imageAlt}"
              class="shot-img"
              onerror="this.parentElement.classList.add('img-missing')"
            />
            ${renderFallbackGraphic(p.theme)}
          </div>
        </div>
        <div class="project-content">
          <div class="project-top">
            <span class="code-line muted">${p.number}</span>
            <span class="badge badge-${p.theme}">${p.category}</span>
          </div>
          <h3>${p.title}</h3>
          <p class="project-desc">${p.description}</p>

          <p class="mini-label">Key Functionality</p>
          <ul class="feature-list">
            ${p.features.map((f) => `<li>${f}</li>`).join("")}
          </ul>

          <div class="tech-row">
            ${p.technologies.map((t) => `<span class="tech-pill">${t}</span>`).join("")}
          </div>

          <div class="card-actions">
            <a href="${repoHref}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-compact">
              GitHub Repository
            </a>
            ${repoNote}
          </div>
        </div>
      </article>
    `;
  }).join("");
}

function renderAutomation(automation) {
  const tabsEl = document.getElementById("stageTabs");
  const focusEl = document.getElementById("automationFocusGrid");
  const nextBtn = document.getElementById("nextStageBtn");
  const codeEl = document.getElementById("detailCode");
  const textEl = document.getElementById("detailText");
  const logEl = document.getElementById("archStatusLine");

  if (!tabsEl || !automation || !automation.stages.length) return;

  let activeIdx = 0;

  function selectStage(index) {
    activeIdx = ((index % automation.stages.length) + automation.stages.length) % automation.stages.length;
    const stage = automation.stages[activeIdx];

    tabsEl.querySelectorAll(".stage-tab").forEach((btn, i) => {
      const selected = i === activeIdx;
      btn.classList.toggle("active", selected);
      btn.setAttribute("aria-selected", String(selected));
    });

    if (codeEl) codeEl.textContent = stage.code;
    if (textEl) textEl.textContent = stage.detail;
    if (logEl) logEl.textContent = `${stage.title}: ${stage.short}`;
  }

  tabsEl.innerHTML = automation.stages.map((stage, idx) => `
    <button
      type="button"
      class="stage-tab ${idx === 0 ? "active" : ""}"
      role="tab"
      aria-selected="${idx === 0}"
      data-index="${idx}"
    >
      <span class="stage-num">0${idx + 1}</span>
      <span class="stage-name">${stage.title}</span>
      <span class="stage-short">${stage.short}</span>
    </button>
  `).join("");

  tabsEl.addEventListener("click", (e) => {
    const tab = e.target.closest(".stage-tab");
    if (tab) selectStage(Number(tab.dataset.index));
  });

  if (nextBtn) {
    nextBtn.addEventListener("click", () => selectStage(activeIdx + 1));
  }

  selectStage(0);

  if (focusEl && Array.isArray(automation.focusAreas)) {
    focusEl.innerHTML = automation.focusAreas.map((item) => `
      <div class="focus-item">
        <span class="code-line">${item.num}</span>
        <h4>${item.title}</h4>
        <p>${item.desc}</p>
      </div>
    `).join("");
  }
}

function renderSkills(skills) {
  const grid = document.getElementById("skillsGrid");
  if (!grid) return;

  grid.innerHTML = skills.map((group) => `
    <div class="skill-card ${group.featured ? "featured-skill" : ""} reveal">
      <h3>${group.category}</h3>
      <ul>
        ${group.items.map((item) => `<li>${item}</li>`).join("")}
      </ul>
    </div>
  `).join("");
}

function renderJourney(journey) {
  const list = document.getElementById("journeyList");
  if (!list) return;

  list.innerHTML = journey.map((step) => `
    <div class="journey-step ${step.current ? "current-step" : ""} reveal">
      <span class="code-line">${step.tag}</span>
      <h3>${step.title}</h3>
      <p>${step.desc}</p>
    </div>
  `).join("");
}

function renderContact(profile) {
  const grid = document.getElementById("contactGrid");
  if (!grid) return;

  grid.innerHTML = `
    <div class="contact-box">
      <div class="contact-top">
        <span class="code-line accent-cyan">EMAIL</span>
        <button type="button" class="copy-action" id="copyEmailBtn">Copy</button>
      </div>
      <a href="mailto:${profile.email}" class="contact-link">${profile.email}</a>
      <span class="contact-note">Direct email for internships &amp; work</span>
    </div>

    <div class="contact-box">
      <div class="contact-top">
        <span class="code-line accent-purple">PHONE</span>
        <button type="button" class="copy-action" id="copyPhoneBtn">Copy</button>
      </div>
      <a href="${profile.phoneHref}" class="contact-link">${profile.phoneDisplay}</a>
      <span class="contact-note">Direct phone contact</span>
    </div>

    <div class="contact-box">
      <div class="contact-top">
        <span class="code-line" style="color: var(--emerald);">GITHUB</span>
        <button type="button" class="copy-action" id="copyGithubBtn">Copy</button>
      </div>
      <a href="${profile.githubProfileUrl}" target="_blank" rel="noopener noreferrer" class="contact-link">
        ${profile.githubUsername}
      </a>
      <span class="contact-note">Opens GitHub profile</span>
    </div>
  `;

  document.getElementById("copyEmailBtn")?.addEventListener("click", () => copyText(profile.email, "email address"));
  document.getElementById("copyPhoneBtn")?.addEventListener("click", () => copyText(profile.phoneDisplay, "phone number"));
  document.getElementById("copyGithubBtn")?.addEventListener("click", () => copyText(profile.githubProfileUrl, "GitHub URL"));
}

function initNavigation() {
  const header = document.getElementById("topbar");
  const menuBtn = document.getElementById("menuBtn");
  const drawer = document.getElementById("navDrawer");
  const navItems = Array.from(document.querySelectorAll(".nav-item[data-target]"));
  const sections = navItems.map((link) => document.getElementById(link.dataset.target)).filter(Boolean);

  if (menuBtn && drawer) {
    menuBtn.addEventListener("click", () => {
      const isOpen = menuBtn.getAttribute("aria-expanded") === "true";
      menuBtn.setAttribute("aria-expanded", String(!isOpen));
      drawer.classList.toggle("open", !isOpen);
    });

    drawer.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        menuBtn.setAttribute("aria-expanded", "false");
        drawer.classList.remove("open");
      });
    });
  }

  function updateScrollState() {
    if (header && !header.classList.contains("scrolled")) {
      header.classList.toggle("scrolled", window.scrollY > 16);
    }
    if (!sections.length) return;
    const scrollPos = window.scrollY + 140;
    let currentId = sections[0]?.id || "home";
    for (const sec of sections) {
      if (sec.offsetTop <= scrollPos) currentId = sec.id;
    }
    navItems.forEach((item) => {
      item.classList.toggle("active", item.dataset.target === currentId);
    });
  }

  window.addEventListener("scroll", updateScrollState, { passive: true });
  updateScrollState();
}

function initReveal() {
  const targets = document.querySelectorAll(".reveal");
  if (!targets.length) return;
  if (!("IntersectionObserver" in window)) {
    targets.forEach((el) => el.classList.add("shown"));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("shown");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.08 }
  );

  targets.forEach((el) => observer.observe(el));
}

function initBackToTop() {
  const btn = document.getElementById("backToTopBtn");
  if (!btn) return;
  btn.addEventListener("click", () => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
  });
}

document.addEventListener("DOMContentLoaded", async () => {
  const data = await loadPortfolioData();
  const profile = data.profile || FALLBACK_DATA.profile;

  const statusEl = document.getElementById("heroStatus");
  const identityEl = document.getElementById("heroIdentity");
  const handleEl = document.getElementById("githubHandle");
  const ghProfileLink = document.getElementById("githubProfileLink");
  const ghReposLink = document.getElementById("githubReposLink");

  if (statusEl && profile.status) statusEl.textContent = profile.status;
  if (identityEl && profile.identityLine) identityEl.textContent = profile.identityLine;
  if (handleEl && profile.githubUsername) handleEl.textContent = profile.githubUsername;
  if (ghProfileLink && profile.githubProfileUrl) ghProfileLink.href = profile.githubProfileUrl;
  if (ghReposLink && profile.githubReposUrl) ghReposLink.href = profile.githubReposUrl;

  renderAboutSpecs(data.about?.specs || FALLBACK_DATA.about.specs);
  renderProjects(data.projects || FALLBACK_DATA.projects, profile);
  renderAutomation(data.automation || FALLBACK_DATA.automation);
  renderSkills(data.skills || FALLBACK_DATA.skills);
  renderJourney(data.journey || FALLBACK_DATA.journey);
  renderContact(profile);

  initNavigation();
  initBackToTop();
  initReveal();
});