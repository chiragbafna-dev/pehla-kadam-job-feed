import { roleGuides } from "./roles.js";
const form = document.querySelector("#filters");
const queryInput = document.querySelector("#query");
const cityInput = document.querySelector("#city");
const count = document.querySelector("#count");
const results = document.querySelector("#jobs");
const pagination = document.querySelector("#pagination");
const pageLabel = document.querySelector("#page");
const previous = document.querySelector("#previous");
const next = document.querySelector("#next");
const clear = document.querySelector("#clear");
const pageSize = 12;
const dateFormat = new Intl.DateTimeFormat("en-IN", {
  day: "numeric", month: "short", year: "numeric", timeZone: "UTC",
});

let jobs = [];
let page = 1;

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function jobCard(job) {
  const card = element("article", "", "card");
  const header = element("header", "", "employer");
  const initials = job.company.split(/\s+/).slice(0, 2).map(word => word[0]).join("");
  const mark = element("span", initials, "employer-mark");
  mark.setAttribute("aria-hidden", "true");
  header.append(mark, element("p", job.company, "company"));

  const facts = element("dl", "", "facts");
  for (const [label, value] of [["Location", job.city], ["Experience", job.experience]]) {
    const fact = element("div");
    fact.append(element("dt", label), element("dd", value));
    facts.append(fact);
  }
  const date = element("time", dateFormat.format(new Date(job.posted_on)));
  date.dateTime = job.posted_on;
  const footer = element("div", "", "card-footer");
  footer.append("Posted ", date);
  const link = element("a", "View details", "detail-link");
  link.href = "#job-" + encodeURIComponent(job.id);
  link.setAttribute("aria-label", "View details for " + job.title + " at " + job.company);
  link.addEventListener("click", event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    returnLink = link;
    returnScroll = window.scrollY;
    history.pushState({ fromFeed: true }, "", link.href);
    syncDetail();
  });
  footer.append(link);
  card.append(header, element("h3", job.title), facts, footer);
  return card;
}

const detailPage = document.querySelector("#detail-page");
const feedPage = document.querySelector("#feed-page");
const description = document.querySelector("#description");
let returnLink;
let returnScroll = 0;

const applyButton = document.querySelector("#apply-job");
const applicationForm = document.querySelector("#application-form");
const applicationStatus = document.querySelector("#application-status");
let storageKey;

applyButton.addEventListener("click", () => {
  applyButton.hidden = true;
  applicationForm.hidden = false;
  description.hidden = true;
  document.querySelector("#form-title").focus();
  window.scrollTo(0, 0);
});

applicationForm.addEventListener("submit", event => {
  event.preventDefault();
  if (!storageKey) return;
  const fields = new FormData(applicationForm);
  try {
    localStorage.setItem(storageKey, JSON.stringify({
      name: fields.get("name").trim(),
      email: fields.get("email").trim(),
      savedAt: new Date().toISOString(),
    }));
  } catch {
    applicationStatus.textContent = "Unable to save. Allow browser storage and try again.";
    return;
  }
  applicationForm.reset();
  applicationForm.hidden = true;
  applicationStatus.textContent = "Application saved on this device.";
  document.querySelector("#close-detail").focus();
});

function syncDetail() {
  const job = jobs.find(item => "#job-" + encodeURIComponent(item.id) === location.hash);
  if (!job) {
    storageKey = null;
    if (!detailPage.hidden) {
      detailPage.hidden = true;
      feedPage.hidden = false;
      document.title = "Fresher Jobs · Pehla Kadam";
      returnLink?.focus({preventScroll: true});
      window.scrollTo(0, returnScroll);
    }
    return;
  }
  document.querySelector("#detail-company").textContent = job.company;
  document.querySelector("#detail-title").textContent = job.title;
  const fields = [["Location", job.city], ["Experience", job.experience],
    ["Posted", dateFormat.format(new Date(job.posted_on))], ["Listing ID", job.id]];
  document.querySelector("#detail-facts").replaceChildren(...fields.map(([label, value]) => {
    const row = element("div");
    row.append(element("dt", label), element("dd", value));
    return row;
  }));
  storageKey = "pehla-kadam:application:" + job.id;
  applicationForm.reset();
  applicationForm.hidden = true;
  try {
    applyButton.hidden = localStorage.getItem(storageKey) !== null;
    applicationStatus.textContent = applyButton.hidden ? "Application saved on this device." : "";
  } catch {
    applyButton.hidden = false;
    applicationStatus.textContent = "";
  }
  const guide = roleGuides[job.title];
  document.querySelector("#role-guide").hidden = !guide;
  if (guide) {
    document.querySelector("#role-summary").textContent = guide.summary;
    document.querySelector("#role-tasks").replaceChildren(...guide.tasks.map(task => element("li", task)));
    document.querySelector("#role-skills").replaceChildren(...guide.skills.map(skill => element("li", skill)));
  }
  description.hidden = false;
  feedPage.hidden = true;
  detailPage.hidden = false;
  document.title = job.title + " · " + job.company + " | Pehla Kadam";
  document.querySelector("#detail-title").focus({preventScroll: true});
  window.scrollTo(0, 0);
}

function closeDetail() {
  if (history.state?.fromFeed) {
    history.back();
  } else {
    history.replaceState(null, "", location.pathname + location.search);
    syncDetail();
  }
}

document.querySelector("#close-detail").addEventListener("click", closeDetail);
window.addEventListener("hashchange", syncDetail);

function render() {
  const query = queryInput.value.trim().toLowerCase();
  const city = cityInput.value;
  const matches = jobs.filter(job =>
    (!city || job.city === city) && job.title.toLowerCase().includes(query)
  );

  const pageCount = Math.max(1, Math.ceil(matches.length / pageSize));
  page = Math.min(page, pageCount);
  const offset = (page - 1) * pageSize;
  results.replaceChildren(...matches.slice(offset, offset + pageSize).map(jobCard));
  count.textContent = matches.length
    ? `${matches.length} ${matches.length === 1 ? "job" : "jobs"} · Newest first`
    : "No jobs match your filters.";
  clear.hidden = !queryInput.value && !city;
  pagination.hidden = pageCount === 1;
  pageLabel.textContent = `Page ${page} of ${pageCount}`;
  previous.disabled = page === 1;
  next.disabled = page === pageCount;
}

function resetPage() {
  page = 1;
  render();
}

function movePage(direction) {
  page += direction;
  render();
  const heading = document.querySelector("#results-title");
  heading.tabIndex = -1;
  heading.focus();
}

try {
  const response = await fetch("./jobs.json");
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  jobs = await response.json();
  const cities = [...new Set(jobs.map(job => job.city))].sort();
  cityInput.append(...cities.map(city => new Option(city, city)));
  form.addEventListener("submit", event => event.preventDefault());
  queryInput.addEventListener("input", resetPage);
  cityInput.addEventListener("change", resetPage);
  clear.addEventListener("click", () => {
    form.reset();
    resetPage();
    queryInput.focus();
  });
  previous.addEventListener("click", () => movePage(-1));
  next.addEventListener("click", () => movePage(1));
  render();
  syncDetail();
} catch (error) {
  count.textContent = "Could not load the job listings. Refresh the page to try again.";
  form.hidden = true;
  console.error(error);
}
