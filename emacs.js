// A very small pretend Emacs for reading a few files.

const windowElement = document.getElementById("window");
const welcome = document.getElementById("welcome");
const modeLine = document.getElementById("mode-line");
const minibuffer = document.getElementById("minibuffer");
const prompt = document.getElementById("prompt");
const input = document.getElementById("input");
const files = [...document.querySelectorAll(".file")];
const bufferList = document.getElementById("buffer-list");
const buffers = [welcome, ...files, bufferList];

let current = welcome;
let previous = welcome;
let prefix = false;     // true after C-x
let onSubmit = null;    // set while the minibuffer asks for a name
let choices = [];       // names that TAB can complete
let gaveUp = false;
let help = false;       // true after C-h
let search = null;      // { query, index, backward } while searching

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

function listBuffers() {
  const items = buffers.map((buffer) => {
    const item = document.createElement("li");
    item.textContent = buffer.dataset.name;
    return item;
  });
  bufferList.querySelector("ul").replaceChildren(...items);
  show(bufferList);
}

// Commands for M-x.
const commands = {
  "find-file": findFile,
  "switch-to-buffer": switchBuffer,
  "list-buffers": listBuffers,
  "help-with-tutorial": () => openByName("emacs.org"),
  "save-buffer": save,
  "save-buffers-kill-terminal": quit,
  "kill-buffer": () => show(welcome),
  "butterfly": () => message("Successfully flipped one bit!"),
  "vim": () => message("no."),
};

function runCommand() {
  ask("M-x ", Object.keys(commands), (name) => {
    if (commands[name]) commands[name]();
    else message("[No match]");
  });
}

function scrollByPages(pages) {
  windowElement.scrollBy(0, pages * windowElement.clientHeight);
}

/* Search */

// Every place in the current buffer where the query appears.
function findMatches(query) {
  const matches = [];
  const walker = document.createTreeWalker(current, NodeFilter.SHOW_TEXT);
  let node;

  while ((node = walker.nextNode())) {
    const text = node.textContent.toLowerCase();
    let start = text.indexOf(query);

    while (query && start !== -1) {
      const range = new Range();
      range.setStart(node, start);
      range.setEnd(node, start + query.length);
      matches.push(range);
      start = text.indexOf(query, start + query.length);
    }
  }
  return matches;
}

function updateSearch() {
  const matches = findMatches(search.query.toLowerCase());
  const label = search.backward ? "I-search backward: " : "I-search: ";
  CSS.highlights?.delete("search");

  if (matches.length === 0) {
    message((search.query ? "Failing " : "") + label + search.query);
    return;
  }

  // Wrap around at both ends.
  const index = ((search.index % matches.length) + matches.length) % matches.length;
  const match = matches[index];
  if (window.Highlight) {
    CSS.highlights.set("search", new Highlight(match));
  }
  match.startContainer.parentElement.scrollIntoView({ block: "center" });
  message(label + search.query);
}

function startSearch(backward) {
  closeMinibuffer();
  search = { query: "", index: backward ? -1 : 0, backward };
  updateSearch();
}

function endSearch() {
  search = null;
  CSS.highlights?.delete("search");
  message("");
}

// Returns true if the key was part of the search.
function searchKey(event, key, ctrl) {
  if (ctrl && (key === "s" || key === "r")) {
    search.backward = key === "r";
    search.index += search.backward ? -1 : 1;
  } else if (key === "backspace") {
    search.query = search.query.slice(0, -1);
  } else if (event.key.length === 1 && !ctrl && !event.altKey) {
    search.query += event.key;
  } else {
    endSearch();
    return key === "enter";
  }
  updateSearch();
  return true;
}

// The key that comes after C-x.
function runPrefixed(key, ctrl) {
  if (ctrl && key === "f") findFile();
  else if (ctrl && key === "b") listBuffers();
  else if (ctrl && key === "s") save();
  else if (ctrl && key === "c") quit();
  else if (!ctrl && key === "b") switchBuffer();
  else if (!ctrl && key === "k") show(welcome);
  else message(`C-x ${ctrl ? "C-" : ""}${key} is undefined`);
}

// Single key bindings. Returns true if the key was used.
function runBinding(event, key, ctrl) {
  const meta = event.altKey && !event.ctrlKey;

  if (ctrl && key === "s") startSearch(false);
  else if (ctrl && key === "r") startSearch(true);
  else if (ctrl && key === "v") scrollByPages(0.8);
  else if (meta && event.code === "KeyV") scrollByPages(-0.8);
  else if (ctrl && key === "p") windowElement.scrollBy(0, -32);
  else if (ctrl && key === "n") windowElement.scrollBy(0, 32);
  else if (ctrl && key === "l") windowElement.focus();
  else if (meta && event.code === "KeyX") runCommand();
  else if (meta && key === "<") windowElement.scrollTo(0, 0);
  else if (meta && key === ">") windowElement.scrollTo(0, windowElement.scrollHeight);
  else return false;

  return true;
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
    help = false;
    if (search) endSearch();
    closeMinibuffer();
    message("Quit");
  } else if (search && searchKey(event, key, ctrl)) {
    event.preventDefault();
  } else if (prefix) {
    event.preventDefault();
    prefix = false;
    message("");
    runPrefixed(key, ctrl);
  } else if (help) {
    event.preventDefault();
    help = false;
    if (key === "t") openByName("emacs.org");
    else show(welcome);
    message("");
  } else if (ctrl && key === "x") {
    event.preventDefault();
    closeMinibuffer();
    prefix = true;
    message("C-x-");
  } else if (ctrl && key === "h") {
    event.preventDefault();
    closeMinibuffer();
    help = true;
    message("C-h- (t for the tutorial)");
  } else if (onSubmit && key === "tab") {
    event.preventDefault();
    complete();
  } else if (onSubmit && key === "enter") {
    event.preventDefault();
    const submit = onSubmit;
    const value = input.value.trim();
    closeMinibuffer();
    submit(value);
  } else if (!onSubmit && runBinding(event, key, ctrl)) {
    event.preventDefault();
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

document.getElementById("give-up").addEventListener("click", () => {
  gaveUp = true;
  document.body.classList.remove("emacs");
  welcome.hidden = true;
  modeLine.hidden = true;
  minibuffer.hidden = true;
  if (search) endSearch();
  bufferList.hidden = true;
  for (const file of files) {
    file.hidden = false;
  }
  window.scrollTo(0, 0);
});

start();
