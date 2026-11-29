"use strict";

function element(tag, text = "", className = "") {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}

function appendText(parent, tag, text, className) {
  if (String(text ?? "").trim()) parent.append(element(tag, text, className));
}

function link(text, url) {
  const anchor = element("a", text);
  try {
    const destination = new URL(url, document.baseURI);
    if (["http:", "https:", "mailto:", "tel:"].includes(destination.protocol)) {
      anchor.href = destination.href;
    }
  } catch {
    return element("span", text);
  }
  return anchor.hasAttribute("href") ? anchor : element("span", text);
}

function icon(name, className) {
  const image = element("img", "", className);
  image.src = `./assets/icons/${name}.svg`;
  image.alt = "";
  return image;
}

function section(parent, title, iconName) {
  const block = element("section");
  const heading = element("h2");
  if (iconName) {
    const badge = element("span", "", "section-icon");
    badge.append(icon(iconName));
    heading.append(badge);
  }
  heading.append(title);
  block.append(heading);
  parent.append(block);
  return block;
}

function entries(parent, title, items, titleKey, subtitleKey, iconName) {
  if (!items?.length) return;
  const block = section(parent, title, iconName);
  for (const item of items) {
    const entry = element("div", "", "entry");
    const heading = element("div", "", "entry-heading");
    heading.append(element("h3", item[titleKey]));
    appendText(heading, "span", item.time, "entry-date");
    entry.append(heading);
    appendText(entry, "p", item[subtitleKey], "secondary");
    appendText(entry, "p", item.details, "details");
    if (item.technologies) entry.append(element("p", `Keywords: ${item.technologies.trim()}`, "secondary"));
    block.append(entry);
  }
}

function linkedEntries(parent, group, key, iconName) {
  if (!group?.[key]?.length) return;
  const block = section(parent, group.title, iconName);
  appendText(block, "p", group.intro, "details");
  for (const item of group[key]) {
    const entry = element("div", "", "entry");
    entry.append(item.link ? link(item.title, item.link) : item.title);
    if (item.tagline) entry.append(` — ${item.tagline}`);
    appendText(entry, "p", item.authors, "secondary");
    appendText(entry, "p", item.conference, "secondary");
    block.append(entry);
  }
}

function list(parent, title, items, renderItem, iconName) {
  if (!items?.length) return;
  const block = title ? section(parent, title, iconName) : element("section");
  const listNode = element("ul");
  for (const item of items) {
    const row = element("li");
    renderItem(row, item);
    listNode.append(row);
  }
  block.append(listNode);
  if (!title) parent.append(block);
}

function contacts(parent, sidebar) {
  const website = sidebar.website?.trim();
  const profiles = {
    telegram: "https://t.me/",
    linkedin: "https://linkedin.com/in/",
    xing: "https://www.xing.com/profile/",
    github: "https://github.com/",
    gitlab: "https://gitlab.com/",
    bitbucket: "https://bitbucket.org/",
    twitter: "https://twitter.com/",
    "stack-overflow": "https://stackoverflow.com/users/",
    codewars: "https://www.codewars.com/users/",
    goodreads: "https://www.goodreads.com/user/show/",
  };
  const websiteIcon = /^(?:https?:\/\/)?(?:[\w-]+\.)*github\.(?:io|com)(?:[/:?#]|$)/i.test(website)
    ? "github"
    : "globe-americas";
  const links = [
    [sidebar.email, `mailto:${sidebar.email}`, "envelope"],
    [sidebar.phone, `tel:${sidebar.phone}`, "phone"],
    [website, website?.includes("://") ? website : `https://${website}`, websiteIcon],
    ...Object.entries(profiles).map(([key, base]) => [
      sidebar[key], base + sidebar[key], key === "github" ? "github" : "link",
    ]),
    [sidebar.pdf && "Résumé PDF", sidebar.pdf, "file-pdf"],
  ].filter(([label]) => label);
  list(parent, "", links, (row, [label, url, iconName]) => {
    row.className = "contact";
    row.append(icon(iconName, "contact-icon"), link(label, url));
  });
}

function render(data) {
  const { sidebar, education, experiences, projects, publications, skills, skills_side: sidebarSkills, footer } = data;
  const profile = data["career-profile"];
  const main = document.querySelector("main");
  const aside = document.querySelector("aside");
  const banner = document.querySelector(".banner");
  banner.querySelector("h1").textContent = sidebar.name;
  document.title = sidebar.name;
  appendText(banner, "p", sidebar.tagline, "tagline");

  if (profile?.summary) appendText(section(main, profile.title, "user"), "p", profile.summary, "details");
  if (!sidebar.education) entries(main, "Education", education, "degree", "university", "graduation-cap");
  entries(main, "Work Experience", experiences, "role", "company", "briefcase");
  entries(main, "Additional Experience", data.additional_experiences, "role", "company", "history");
  linkedEntries(main, projects, "assignments", "award");
  linkedEntries(main, publications, "papers", "file-alt");

  if (skills?.toolset?.length) {
    const block = section(main, skills.title, "chart-line");
    for (const { name, level } of skills.toolset) {
      const percent = Math.max(0, Math.min(100, Number.parseFloat(level) || 0));
      const row = element("div", "", "skill");
      const bar = element("progress");
      bar.max = 100;
      bar.value = percent;
      bar.setAttribute("aria-label", name);
      row.append(element("span", name), bar, element("span", `${percent}%`));
      block.append(row);
    }
  }

  contacts(aside, sidebar);
  if (sidebar.education) entries(aside, "Education", education, "degree", "university", "graduation-cap");
  list(aside, "Interests", sidebar.interests, (row, item) => {
    row.append(item.link ? link(item.item, item.link) : item.item);
  }, "star");
  list(aside, "Technical Skills", sidebarSkills, (row, group) => {
    row.append(element("h3", group.category), element("p", group.skill.join(", "), "secondary"));
  }, "wrench");
  list(aside, "Languages", sidebar.languages, (row, { idiom, level }) => {
    row.append(idiom);
    if (level) row.append(element("span", ` (${level})`, "secondary"));
  }, "language");

  if (footer?.name) {
    const node = document.querySelector("footer");
    const heart = element("span", "", "footer-heart");
    heart.setAttribute("aria-hidden", "true");
    node.append(footer.url ? link(footer.name, footer.url) : footer.name, " ", heart);
    node.hidden = false;
  }
}

function setupDesign() {
  const picker = document.getElementById("design");
  const storageKey = "resume-design";
  try {
    const saved = localStorage.getItem(storageKey);
    if (Array.from(picker.options).some(option => option.value === saved)) picker.value = saved;
  } catch {
    // The design selector also works when browser storage is unavailable.
  }
  document.documentElement.dataset.design = picker.value;
  picker.addEventListener("change", () => {
    document.documentElement.dataset.design = picker.value;
    try {
      localStorage.setItem(storageKey, picker.value);
    } catch {
      // Keep the selection for the current visit.
    }
  });
}

async function loadResume() {
  const status = document.querySelector(".status");
  status.hidden = false;
  try {
    const response = await fetch("./data.yml", { cache: "no-cache" });
    if (!response.ok) throw new Error(`Unable to load data.yml (HTTP ${response.status})`);
    const data = jsyaml.load(await response.text(), { schema: jsyaml.JSON_SCHEMA });
    render(data);
    document.querySelector(".sheet").hidden = false;
    const actions = document.querySelector(".actions");
    setupDesign();
    actions.querySelector("button").addEventListener("click", () => window.print());
    actions.hidden = false;
    status.hidden = true;
  } catch (error) {
    console.error(error);
    status.textContent = "The résumé could not be loaded.";
    status.append(" ", link("Open the résumé data", "./data.yml"));
  }
}

loadResume();
