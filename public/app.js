const examples = [
  { label: "Plants", value: "I like plants, but I don’t know what to build." },
  { label: "Sports", value: "I like basketball and want to explore something new." },
  { label: "Space", value: "I’m curious about space and how things move." }
];
const ideaForm = document.querySelector("#idea-form");
const ideaInput = document.querySelector("#idea");
const secondIdeaInput = document.querySelector("#second-idea");
const materialsInput = document.querySelector("#materials");
const projectType = document.querySelector("#project-type");
const projectTime = document.querySelector("#project-time");
const difficulty = document.querySelector("#difficulty");
const optionalDetailsToggle = document.querySelector("#optional-details-toggle");
const optionalDetails = document.querySelector("#optional-details");
const generateButton = document.querySelector("#generate");
const resultCard = document.querySelector("#result-card");
const result = document.querySelector("#result");
const projectDocument = document.querySelector("#project-document");
const projectTitle = document.querySelector("#project-title");
const projectOverview = document.querySelector("#project-overview");
const projectBlocks = document.querySelector("#project-blocks");
const blocksList = document.querySelector("#blocks-list");
const projectLinks = document.querySelector("#project-links");
const linksList = document.querySelector("#links-list");
const chapterList = document.querySelector("#chapter-list");
const chapterContent = document.querySelector("#chapter-content");
const riskWarning = document.querySelector("#risk-warning");
const suppliesPanel = document.querySelector("#supplies-panel");
const suppliesList = document.querySelector("#supplies-list");
const printPlanButton = document.querySelector("#print-plan");
const newIdeaButton = document.querySelector("#new-idea");
const printPlanContent = document.querySelector("#print-plan-content");
const saveButton = document.querySelector("#save");
const savedMessage = document.querySelector("#saved");
const favoritesEmpty = document.querySelector("#favorites-empty");
const favoritesList = document.querySelector("#favorites-list");
const storageKey = "sparkidea-saved-ideas";
let requestDifferentIdea = false;

optionalDetailsToggle.addEventListener("click", () => {
  const expanded = optionalDetailsToggle.getAttribute("aria-expanded") === "true";
  optionalDetailsToggle.setAttribute("aria-expanded", String(!expanded));
  optionalDetailsToggle.querySelector("span").textContent = expanded ? "+" : "−";
  optionalDetails.hidden = expanded;
});

function getSupplyItems(text) {
  const section = getSection(text, "BUILDING BLOCKS", "LINKS|CHAPTER");
  return section
    .split("\n")
    .map((line) => line.replace(/^\s*[-*•]\s*/, "").trim())
    .filter((line) => line && !/^building blocks:?$/i.test(line));
}

function getSection(text, heading, nextHeading) {
  return text.match(new RegExp(`${heading}:\\s*([\\s\\S]*?)(?=\\n\\s*${nextHeading}:|$)`, "i"))?.[1] || "";
}

function getIdeaText(text) {
  return getSection(text, "IDEA", "BUILDING BLOCKS").trim();
}

function getStepItems(text) {
  return [...text.matchAll(/CHAPTER\s+\d+:[^\n]*\n([\s\S]*?)(?=\nCHAPTER\s+\d+:|$)/gi)].map((match) => match[1].trim()).filter(Boolean);
}

function getDocumentPart(text, heading, nextHeadings) {
  const next = nextHeadings.join("|");
  return text.match(new RegExp(`^${heading}:\\s*([\\s\\S]*?)(?=^(${next}):|$)`, "im"))?.[1]?.trim() || "";
}

function renderProjectDocument(text) {
  const title = getDocumentPart(text, "TITLE", ["IDEA", "BUILDING BLOCKS", "LINKS", "CHAPTER"]);
  const idea = getDocumentPart(text, "IDEA", ["BUILDING BLOCKS", "LINKS", "CHAPTER"]);
  const blocks = getSupplyItems(text);
  const links = [...text.matchAll(/^[-*]\s+\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/gim)].slice(0, 3);
  const chapters = [...text.matchAll(/^[#*\s]*CHAPTER\s+(\d+):[^\r\n]*[\r\n]+[\s\S]*?(?=^[#*\s]*CHAPTER\s+\d+:|$)/gim)]
    .map((match) => {
      const lines = match[0].trim().split(/\r?\n/);
      const heading = lines.shift().match(/CHAPTER\s+(\d+):\s*(.*)$/i);
      return { number: heading?.[1] || "", title: heading?.[2].replace(/[*_#]/g, "").trim() || "", body: lines.join("\n").replace(/^[*_]+|[*_]+$/g, "").trim() };
    })
    .filter((chapter) => chapter.title && chapter.body);
  projectTitle.textContent = title || "Your project plan";
  projectOverview.textContent = idea;
  blocksList.replaceChildren(...blocks.map((block) => { const item = document.createElement("li"); item.textContent = block; return item; }));
  projectBlocks.hidden = blocks.length === 0;
  linksList.replaceChildren(...links.map(([, label, url]) => { const link = document.createElement("a"); link.href = url; link.target = "_blank"; link.rel = "noopener noreferrer"; link.textContent = label; return link; }));
  projectLinks.hidden = links.length === 0;
  chapterList.replaceChildren();
  chapterContent.replaceChildren();
  chapters.forEach((chapter, index) => {
    const id = `chapter-${chapter.number}`;
    const navButton = document.createElement("button"); navButton.type = "button"; navButton.textContent = `${chapter.number}. ${chapter.title}`;
    navButton.addEventListener("click", () => document.querySelector(`#${id}`).scrollIntoView({ behavior: "smooth" }));
    chapterList.append(navButton);
    const section = document.createElement("section"); section.className = "chapter"; section.id = id;
    const heading = document.createElement("h2"); heading.textContent = `${chapter.number}. ${chapter.title}`; section.append(heading);
    chapter.body.split(/\n\s*\n/).filter(Boolean).forEach((paragraph) => { const p = document.createElement("p"); p.textContent = paragraph.trim(); section.append(p); });
    chapterContent.append(section);
    if (index === 0) navButton.classList.add("active");
  });
  projectDocument.hidden = false;
}

function hasRiskySteps(text) {
  const riskyWords = /dangerous|explos|weapon|fire|flame|burn|chemical|poison|pressure|high voltage|mains electricity|self-harm|injur|illegal|damage property/i;
  return getStepItems(text).some((step) => riskyWords.test(step));
}

function renderRiskWarning(text) {
  riskWarning.hidden = !hasRiskySteps(text);
}

function renderSupplyChecklist(text) {
  const supplies = getSupplyItems(text);
  suppliesList.replaceChildren(...supplies.map((supply, index) => {
    const item = document.createElement("li");
    const label = document.createElement("label");
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.id = `supply-${index}`;
    const text = document.createElement("span");
    text.textContent = supply;
    label.append(checkbox, text);
    item.append(label);
    return item;
  }));
  suppliesPanel.hidden = supplies.length === 0;
}

function renderPrintPlan(text) {
  const supplies = getSupplyItems(text);
  const steps = getStepItems(text);
  document.querySelector("#print-plan-details").textContent = `${projectType.value} project · ${projectTime.value}`;
  document.querySelector("#print-plan-idea").textContent = getIdeaText(text) || text;
  document.querySelector("#print-plan-supplies").replaceChildren(...supplies.map((supply) => {
    const item = document.createElement("li");
    item.textContent = supply;
    return item;
  }));
  document.querySelector("#print-plan-steps").replaceChildren(...steps.map((step) => {
    const item = document.createElement("li");
    item.textContent = step;
    return item;
  }));
  printPlanContent.dataset.ready = "true";
  printPlanButton.disabled = false;
}

function getFavorites() {
  try {
    return JSON.parse(localStorage.getItem(storageKey) || "[]");
  } catch {
    return [];
  }
}

function renderFavorites() {
  const favorites = getFavorites();
  favoritesEmpty.hidden = favorites.length > 0;
  favoritesList.replaceChildren(...favorites.map((favorite, index) => {
    const article = document.createElement("article");
    article.className = "favorite";
    const heading = document.createElement("h3");
    heading.textContent = favorite.startingIdea || "Material-based idea";
    const details = document.createElement("p");
    const time = favorite.projectTime ? `Time: ${favorite.projectTime}` : "Time not recorded";
    const materials = favorite.materials ? `Materials: ${favorite.materials}` : "No materials listed";
    const secondIdea = favorite.secondIdea ? `Second idea: ${favorite.secondIdea}` : "";
    details.textContent = [time, materials, secondIdea].filter(Boolean).join(" · ");
    const idea = document.createElement("p");
    idea.textContent = favorite.result;
    const remove = document.createElement("button");
    remove.className = "remove-favorite";
    remove.type = "button";
    remove.textContent = "Remove";
    remove.addEventListener("click", () => {
      const updated = getFavorites();
      updated.splice(index, 1);
      localStorage.setItem(storageKey, JSON.stringify(updated));
      renderFavorites();
    });
    article.append(heading, details, idea, remove);
    return article;
  }));
}

document.querySelector("#examples-list").replaceChildren(...examples.map((example) => {
  const button = document.createElement("button");
  button.className = "example";
  button.type = "button";
  button.textContent = example.label;
  button.addEventListener("click", () => { ideaInput.value = example.value; ideaInput.focus(); });
  return button;
}));

ideaForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  generateButton.disabled = true;
  generateButton.textContent = "Thinking…";
  resultCard.hidden = false;
  suppliesPanel.hidden = true;
  riskWarning.hidden = true;
  suppliesList.replaceChildren();
  printPlanContent.dataset.ready = "false";
  printPlanButton.disabled = true;
  result.textContent = "SparkIDEA is thinking of something creative…";
  savedMessage.hidden = true;
  const variation = requestDifferentIdea;
  requestDifferentIdea = false;
  try {
    const response = await fetch("/api/generate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ idea: ideaInput.value, secondIdea: secondIdeaInput.value, materials: materialsInput.value, projectType: projectType.value, projectTime: projectTime.value, difficulty: difficulty.value, variation }) });
    const data = await response.json();
    if (!response.ok) {
      if (data.error?.fix) console.error(data.error.fix);
      throw new Error(data.error?.message || data.error || "I couldn’t make an idea right now.");
    }
    renderProjectDocument(data.result);
    result.textContent = data.result;
    renderRiskWarning(data.result);
    renderSupplyChecklist(data.result);
    renderPrintPlan(data.result);
    newIdeaButton.hidden = false;
  } catch (error) {
    result.textContent = error.message || "I couldn’t make an idea right now. Please check the OpenAI key and your internet connection.";
  } finally {
    generateButton.disabled = false;
    generateButton.innerHTML = "Generate Idea <span aria-hidden=\"true\">→</span>";
  }
});

newIdeaButton.addEventListener("click", () => {
  requestDifferentIdea = true;
  ideaForm.requestSubmit();
});

printPlanButton.addEventListener("click", () => {
  if (printPlanContent.dataset.ready === "true") window.print();
});

saveButton.addEventListener("click", () => {
  const saved = getFavorites();
  saved.push({ startingIdea: ideaInput.value, secondIdea: secondIdeaInput.value, materials: materialsInput.value, projectTime: projectTime.value, result: result.textContent, savedAt: new Date().toISOString() });
  localStorage.setItem(storageKey, JSON.stringify(saved));
  savedMessage.hidden = false;
  renderFavorites();
});

renderFavorites();
