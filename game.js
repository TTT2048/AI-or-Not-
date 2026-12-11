"use strict";

const get = (id) => document.getElementById(id);
const sides = ["a", "b"];
const panels = sides.map(side => ({
  side, card: get("card-" + side), photo: get("photo-" + side), zoom: get("zoom-" + side),
  error: get("error-" + side), label: get("pick-" + side),
  button: document.querySelector('[data-side="' + side + '"]'),
  loaded: false, failed: false,
}));
const rounds = 10;
const dayMs = 86_400_000;
const cacheKey = "second-look:pairs:v2";
const dateFormat = new Intl.DateTimeFormat("en", { timeZone: "UTC", month: "short", day: "numeric", year: "numeric" });
let day;
let puzzle;
let state;

function shuffle(items, seed) {
  const shuffled = [...items];
  for (let i = shuffled.length - 1; i > 0; i--) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const j = Math.floor(seed / 4294967296 * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

function selectPairs(dayNumber) {
  const date = new Date(dayNumber * dayMs).toISOString().slice(0, 10);
  const pairs = window.SECOND_LOOK_PAIRS;
  const featured = window.SECOND_LOOK_DAYS[date];
  const seed = Math.imul(dayNumber, 0x9e3779b1);
  const selected = featured
    ? featured.map(id => pairs.find(pair => pair.id === id))
    : shuffle(pairs, seed).slice(0, rounds);
  const positions = shuffle([...Array(5).fill("a"), ...Array(5).fill("b")], seed ^ 0x92da7329);
  return selected.map((pair, index) => ({
    ...pair, answer: positions[index],
    images: positions[index] === "a" ? { a: pair.ai, b: pair.real } : { a: pair.real, b: pair.ai },
  }));
}

function readState() {
  const signature = puzzle.map(({ id, answer }) => id + "-" + answer).join(",");
  const fresh = { day, signature, picks: [], step: 0 };
  try {
    const saved = JSON.parse(localStorage.getItem(cacheKey));
    if (saved?.day === day && saved.signature === signature &&
        Array.isArray(saved.picks) && saved.picks.length <= rounds &&
        saved.picks.every(pick => sides.includes(pick)) &&
        Number.isInteger(saved.step) && saved.step >= 0 && saved.step <= saved.picks.length &&
        saved.picks.length - saved.step <= 1) {
      return saved;
    }
  } catch {
    // Progress can still be held in memory.
  }
  return fresh;
}

function save() {
  try {
    localStorage.setItem(cacheKey, JSON.stringify(state));
  } catch {
    // Progress can still be held in memory.
  }
}

function isCorrect(index) {
  return state.picks[index] === puzzle[index].answer;
}

function total() {
  return state.picks.filter((_, index) => isCorrect(index)).length;
}

function updateChoices() {
  const answered = state.step < state.picks.length;
  const bothLoaded = panels.every(panel => panel.loaded);
  for (const panel of panels) {
    panel.button.disabled = answered || !bothLoaded;
    panel.zoom.disabled = !panel.loaded;
    panel.error.hidden = !panel.failed;
  }
  get("load-error").hidden = !panels.some(panel => panel.failed);
}

function loadImage(panel, image, force = false) {
  if (!force && panel.photo.getAttribute("src") === image.src) return;
  panel.loaded = false;
  panel.failed = false;
  panel.photo.hidden = false;
  panel.photo.alt = image.alt;
  panel.photo.src = image.src;
  panel.loaded = panel.photo.complete && panel.photo.naturalWidth > 0;
}

function render() {
  const finished = state.step === rounds;
  get("play").hidden = finished;
  get("results").hidden = !finished;
  if (finished) {
    renderResults();
    return;
  }

  const index = state.step;
  const pair = puzzle[index];
  const picked = state.picks[index];
  get("round-title").textContent = "Round " + (index + 1) + " / " + rounds;
  get("theme").textContent = pair.theme;
  get("score").textContent = "Score " + total() + " / " + rounds;
  const bars = puzzle.map((_, i) => {
    const bar = document.createElement("li");
    const label = i < state.picks.length ? (isCorrect(i) ? "correct" : "wrong") : i === index ? "current" : "upcoming";
    bar.className = label;
    bar.setAttribute("aria-label", "Round " + (i + 1) + " " + label);
    return bar;
  });
  get("progress").replaceChildren(...bars);

  for (const panel of panels) {
    const letter = panel.side.toUpperCase();
    const generated = panel.side === pair.answer;
    panel.card.classList.toggle("answer", Boolean(picked) && generated);
    panel.card.classList.toggle("missed", picked === panel.side && !generated);
    panel.label.textContent = picked ? (generated ? letter + " · AI-generated" : letter + " · Real photo") : "Pick " + letter;
    loadImage(panel, pair.images[panel.side]);
  }
  updateChoices();
  get("feedback").hidden = !picked;
  if (picked) {
    const correct = isCorrect(index);
    const letter = pair.answer.toUpperCase();
    get("verdict").textContent = (correct ? "Correct. " : "Good try. ") + "Image " + letter + " was made by AI.";
    get("verdict").className = correct ? "correct" : "wrong";
    get("reveal").textContent = pair.note;
    get("credit").href = pair.source;
    get("next-label").textContent = index + 1 === rounds ? "See results" : "Next pair";
  }
}

function renderResults() {
  get("results-title").textContent = total() + " out of " + rounds;
  get("result-detail").textContent = "You spotted the AI image in " + total() + " of today's " + rounds + " pairs.";
  get("result-strip").replaceChildren(...puzzle.map((_, index) => {
    const cell = document.createElement("li");
    const correct = isCorrect(index);
    cell.className = correct ? "correct" : "wrong";
    cell.textContent = correct ? "✓" : "×";
    cell.setAttribute("aria-label", "Round " + (index + 1) + (correct ? " correct" : " wrong"));
    return cell;
  }));
  get("review").replaceChildren(...puzzle.map((pair, index) => {
    const row = document.createElement("li");
    row.textContent = pair.theme + " · AI was " + pair.answer.toUpperCase() + ". You picked " + state.picks[index].toUpperCase() + ".";
    const link = document.createElement("a");
    link.href = pair.source;
    link.textContent = "Original photo ↗";
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    row.append(" ", link);
    return row;
  }));
  updateClock();
}

function guess(side) {
  if (state.step !== state.picks.length || state.step === rounds || panels.some(panel => !panel.loaded)) return;
  state.picks.push(side);
  save();
  render();
  get("next").focus();
}

function updateClock() {
  const seconds = Math.max(0, Math.ceil(((day + 1) * dayMs - Date.now()) / 1000));
  get("countdown").textContent = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map(value => String(value).padStart(2, "0")).join(":");
}

function refreshDay() {
  const now = Math.floor(Date.now() / dayMs);
  if (now !== day) {
    day = now;
    puzzle = selectPairs(day);
    state = readState();
    get("puzzle-date").dateTime = new Date(day * dayMs).toISOString().slice(0, 10);
    get("puzzle-date").textContent = "Daily puzzle · " + dateFormat.format(day * dayMs);
    get("share-status").textContent = "";
    get("share-text").hidden = true;
    if (get("image-dialog").open) get("image-dialog").close();
    render();
  }
  updateClock();
}

for (const panel of panels) {
  panel.photo.addEventListener("load", () => {
    panel.loaded = true;
    panel.failed = false;
    updateChoices();
  });
  panel.photo.addEventListener("error", () => {
    panel.loaded = false;
    panel.failed = true;
    panel.photo.hidden = true;
    updateChoices();
  });
  panel.button.addEventListener("click", () => guess(panel.side));
  panel.zoom.addEventListener("click", () => {
    get("large-photo").src = panel.photo.src;
    get("large-photo").alt = panel.photo.alt;
    get("image-dialog").showModal();
  });
}
get("retry").addEventListener("click", () => {
  for (const panel of panels.filter(panel => panel.failed)) {
    loadImage(panel, puzzle[state.step].images[panel.side], true);
  }
  updateChoices();
});
get("next").addEventListener("click", () => {
  if (state.step >= state.picks.length) return;
  state.step++;
  save();
  render();
  get(state.step === rounds ? "results-title" : "round-title").focus();
});
get("open-help").addEventListener("click", () => get("help-dialog").showModal());
document.addEventListener("keydown", event => {
  if (event.repeat || event.ctrlKey || event.metaKey || event.altKey ||
      get("help-dialog").open || get("image-dialog").open) return;
  if (event.key === "1") guess("a");
  if (event.key === "2") guess("b");
});
get("share").addEventListener("click", async () => {
  const marks = puzzle.map((_, index) => isCorrect(index) ? "🟩" : "🟥").join("");
  const url = location.protocol.startsWith("http") ? "\n" + new URL("./", location.href).href : "";
  const message = "Second Look · " + dateFormat.format(day * dayMs) + "\n" + marks + " " + total() + "/" + rounds + url;
  try {
    await navigator.clipboard.writeText(message);
    get("share-status").textContent = "Results copied.";
  } catch {
    const field = get("share-text");
    field.value = message;
    field.hidden = false;
    field.focus();
    field.select();
    get("share-status").textContent = "Copy the selected results to share them.";
  }
});
window.addEventListener("storage", event => {
  if (event.key !== cacheKey || !event.newValue) return;
  const other = readState();
  if (other.step >= state.step && other.picks.length >= state.picks.length) {
    state = other;
    render();
  }
});
refreshDay();
setInterval(refreshDay, 1000);
