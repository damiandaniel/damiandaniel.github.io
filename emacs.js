// A very small pretend Emacs for reading a few files.

const windowElement = document.getElementById("window");
const welcome = document.getElementById("welcome");
const modeLine = document.getElementById("mode-line");
const minibuffer = document.getElementById("minibuffer");
const prompt = document.getElementById("prompt");
const input = document.getElementById("input");
const files = [...document.querySelectorAll(".file")];
const buffers = [welcome, ...files];

let current = welcome;
let previous = welcome;
let prefix = false;     // true after C-x
let onSubmit = null;    // set while the minibuffer asks for a name
let choices = [];       // names that TAB can complete
let gaveUp = false;

// Put the email addresses together, so simple scrapers don't find them.
for (const item of document.querySelectorAll(".email")) {
  const address = `${item.dataset.user}@${item.dataset.domain}`;
  const link = document.createElement("a");
  link.href = `mailto:${address}`;
  link.textContent = address;
  item.replaceChildren(link);
}

function message(text) {
  prompt.textContent = text;
}

function show(buffer) {
  if (buffer !== current) {
    previous = current;
    current = buffer;
  }
  for (const other of buffers) {
    other.hidden = other !== buffer;
  }
  modeLine.textContent = `-:---  ${buffer.dataset.name}   All L1   (Org)`;
  windowElement.scrollTop = 0;
}

function closeMinibuffer() {
  onSubmit = null;
  input.hidden = true;
  input.value = "";
  message("");
  windowElement.focus();
}

function ask(question, names, submit) {
  choices = names;
  onSubmit = submit;
  message(question);
  input.hidden = false;
  input.focus();
}

function openByName(name) {
  const buffer = buffers.find((b) => b.dataset.name === name);
  if (buffer) {
    show(buffer);
  } else {
    message(`no such file: ${name}`);
  }
}

function findFile() {
  const names = files.map((file) => file.dataset.name);
  ask("Find file: ~/", names, openByName);
}

function switchBuffer() {
  const names = buffers.map((buffer) => buffer.dataset.name);
  const fallback = previous.dataset.name;
  ask(`Switch to buffer (default ${fallback}): `, names, (name) => openByName(name || fallback));
}

function cycle(step) {
  const index = buffers.indexOf(current);
  show(buffers[(index + step + buffers.length) % buffers.length]);
}

function complete() {
  const matches = choices.filter((name) => name.startsWith(input.value));
  if (matches.length === 1) {
    input.value = matches[0];
  } else {
    message(`[${matches.join("  ") || "no match"}] `);
  }
}

function save() {
  message("Where are you trying to save to? Cookies? No, I didn't make any");
}

function quit() {
  message("you can't quit, it's a website");
}

// The key that comes after C-x.
function runPrefixed(key, ctrl) {
  if (ctrl && key === "f") findFile();
  else if (key === "s") save();
  else if (ctrl && key === "c") quit();
  else if (!ctrl && key === "b") switchBuffer();
  else if (!ctrl && key === "k") show(welcome);
  else if (key === "arrowleft") cycle(-1);
  else if (key === "arrowright") cycle(1);
  else message(`C-x ${ctrl ? "C-" : ""}${key} is undefined`);
}

function onKey(event) {
  if (gaveUp || ["Control", "Shift", "Alt", "AltGraph", "Meta"].includes(event.key)) {
    return;
  }
  const key = event.key.toLowerCase();
  const ctrl = event.ctrlKey && !event.altKey;

  if (ctrl && key === "g") {
    event.preventDefault();
    prefix = false;
    closeMinibuffer();
    message("Quit");
  } else if (prefix) {
    event.preventDefault();
    prefix = false;
    message("");
    runPrefixed(key, ctrl);
  } else if (ctrl && key === "x") {
    event.preventDefault();
    closeMinibuffer();
    prefix = true;
    message("C-x-");
  } else if (ctrl && key === "s") {
    // Plain Ctrl+S would open the browser's save dialog.
    event.preventDefault();
    save();
  } else if (onSubmit && key === "tab") {
    event.preventDefault();
    complete();
  } else if (onSubmit && key === "enter") {
    event.preventDefault();
    const submit = onSubmit;
    const value = input.value.trim();
    closeMinibuffer();
    submit(value);
  }
}

// Without JavaScript the page is just all a few files. With it, start Emacs.
function start() {
  document.body.classList.add("emacs");
  modeLine.hidden = false;
  minibuffer.hidden = false;
  show(welcome);
  windowElement.focus();
  document.addEventListener("keydown", onKey);
}

const menu = document.getElementById("menu");
const menuTitles = [...document.querySelectorAll(".menu-bar button")];

function closeMenu() {
  menu.hidden = true;
  for (const title of menuTitles) {
    title.setAttribute("aria-expanded", "false");
  }
}

function openMenu(title) {
  closeMenu();
  title.setAttribute("aria-expanded", "true");
  menu.hidden = false;
  const box = title.getBoundingClientRect();
  const maxLeft = document.documentElement.clientWidth - menu.offsetWidth;
  menu.style.left = `${Math.min(box.left, maxLeft) + window.scrollX}px`;
  menu.style.top = `${box.bottom + window.scrollY}px`;
}

document.addEventListener("click", (event) => {
  const title = event.target.closest(".menu-bar button");
  if (title && title.getAttribute("aria-expanded") !== "true") {
    openMenu(title);
  } else {
    closeMenu();
  }
});

for (const title of menuTitles) {
  title.addEventListener("pointerenter", (event) => {
    if (!menu.hidden && event.pointerType === "mouse") {
      openMenu(title);
    }
  });
}

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" || (event.ctrlKey && event.key.toLowerCase() === "g")) {
    closeMenu();
  }
});

function giveUp(heading) {
  gaveUp = true;
  document.body.classList.remove("emacs");
  // Keep only the title, with a new text, and the donation section.
  const title = welcome.querySelector("h1");
  title.textContent = heading;
  welcome.replaceChildren(title, document.getElementById("donate"));
  welcome.hidden = false;
  modeLine.hidden = true;
  minibuffer.hidden = true;
  for (const file of files) {
    file.hidden = false;
  }
  window.scrollTo(0, 0);
}

document.getElementById("give-up").addEventListener("click", () => {
  giveUp("Really? You give up, I expected more from you /:");
});

const isPhone = matchMedia("(pointer: coarse)").matches && Math.min(screen.width, screen.height) < 600;

if (isPhone) {
  giveUp("Try this on Desktop.");
} else {
  start();
}
