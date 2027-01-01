// PEOPLE & PRODUCERS PAGE
//
// The first draft rendered Tailwind utility classes (p-5, lg:grid-cols-3,
// xl:grid-cols-4, text-4xl, ...) that were never compiled into index.html's
// inline Tailwind subset. The cards collapsed to two cramped columns with no
// bottom padding and the track titles were clipped by the card border.
//
// These checks keep the page self-contained: its own stylesheet, its own
// people-* classes, slug-safe profile routes, and clean /people deep links.
//
// Offline, no server, no network.
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (file) => readFileSync(join(ROOT, file), "utf8");

const js = read("people.js");
const css = read("people.css");
const html = read("index.html");
const sw = read("sw.js");
const account = read("account.js");
const layout = read("nav-layout.js");

let failures = 0;
const check = (name, pass, detail) => {
  if (pass) console.log("  PASS  " + name);
  else {
    failures++;
    console.log("  FAIL  " + name + (detail ? "  -> " + detail : ""));
  }
};

/* ---- 1. linked, precached, and styled by its own stylesheet -------------- */
const cssToken = /people\.css\?v=([^"'&)\s]+)/.exec(html);
const jsToken = /people\.js\?v=([^"'&)\s]+)/.exec(html);
check("people.css is linked from index.html", !!cssToken);
check("people.js is linked from index.html", !!jsToken);
check("people.css is precached with the same token in sw.js",
  !!cssToken && sw.includes(`'./people.css?v=${cssToken[1]}'`),
  cssToken ? `index=${cssToken[1]}` : "missing");
check("people.js is precached with the same token in sw.js",
  !!jsToken && sw.includes(`'./people.js?v=${jsToken[1]}'`),
  jsToken ? `index=${jsToken[1]}` : "missing");

/* Every people-* class the script emits must have a rule in people.css. That
   is the exact failure mode that broke the first version: markup asking for
   styles no loaded stylesheet defines. */
const emitted = new Set([...js.matchAll(/\bpeople-[a-z][a-z-]*\b/g)].map((m) => m[0]));
emitted.delete("people-mount"); // index.html's mount point, not a styled element
const unstyled = [...emitted].filter((cls) => !new RegExp(`\\.${cls}(?![a-z-])`).test(css));
check("every people-* class used by people.js is defined in people.css",
  unstyled.length === 0, unstyled.join(", "));
check("people.css no longer relies on the uncompiled Tailwind utilities",
  !/class="people-card block bg-white\/5/.test(js) && /\.people-card\s*\{[\s\S]*?padding:\s*18px/.test(css));
check("the people grid scales across 1, 2, 3 and 4 columns",
  /grid-template-columns:\s*minmax\(0,\s*1fr\)/.test(css) &&
  /repeat\(2,\s*minmax\(0,\s*1fr\)\)/.test(css) &&
  /repeat\(3,\s*minmax\(0,\s*1fr\)\)/.test(css) &&
  /repeat\(4,\s*minmax\(0,\s*1fr\)\)/.test(css));
check("card track list is clamped inside the card instead of clipping at its border",
  /\.people-tracks\s*\{[\s\S]*?-webkit-line-clamp:\s*2[\s\S]*?overflow:\s*hidden/.test(css) &&
  /\.people-card\s*\{[\s\S]*?min-height:\s*152px/.test(css));

/* ---- 2. deep links and navigation --------------------------------------- */
check("account.js routes /people to the people page", /people:\s*"\/people"/.test(account));
check("account.js resolves /people/<slug> on cold load and popstate",
  /mPeopleRoute[\s\S]*?thwOpenProducer/.test(account) &&
  /\/people\\\/\(\[\^\\\/\]\+\)[\s\S]*?thwOpenProducer/.test(account));
check("account.js leaves a producer profile URL alone when switching to people",
  /keepPeopleProfile\s*=\s*page === "people"[\s\S]*?!keepPeopleProfile/.test(account));
check("the rail layout links to People & Producers",
  /\["people",\s*"People & Producers",\s*"fa-users"\]/.test(layout));
check("the profile view opens songs through the shared song page",
  /openSongPage\(track\.getAttribute\("data-song-title"\)\)/.test(js));

/* ---- 3. run the real script against a tiny fake DOM ---------------------- */
function runPeople(tracks) {
  const mountEl = { innerHTML: "" };
  const sectionEl = {
    querySelector: (sel) => (sel === ".people-mount" ? mountEl : null),
    addEventListener: () => {},
    contains: () => true,
  };
  const location = { pathname: "/people", hash: "" };
  const history = {
    pushState(_state, _title, url) { try { location.pathname = new URL(url, "https://x").pathname; } catch (_) { location.pathname = url; } },
  };
  const document = {
    readyState: "complete",
    getElementById: (id) => (id === "page-section-people" ? sectionEl : null),
    addEventListener: () => {},
    querySelectorAll: () => [],
  };
  const windowObj = {
    location,
    history,
    switchAppPage: () => {},
    songPagePath: (title) => "/" + String(title).toLowerCase().replace(/[^a-z0-9]+/g, "-"),
    addEventListener: () => {},
  };
  windowObj.window = windowObj;
  const context = vm.createContext({
    window: windowObj,
    document,
    location,
    history,
    trackList: tracks,
    console,
    Map,
    Set,
    Number,
    String,
    Array,
    Math,
    encodeURIComponent,
    decodeURIComponent,
  });
  vm.runInContext(js, context, { filename: "people.js" });
  return { windowObj, mountEl, location };
}

const sampleTracks = [
  { title: "Alpha", producer: "Nick Mira & DT", year: 2018, category: "sessions", duration: 185 },
  { title: "Beta", producer: "Nick Mira", year: 2019, category: "leaks", duration: 200 },
  { title: "Gamma", producer: "DY Krazy", year: 2018, category: "sessions", duration: 140 },
  { title: "Delta", producer: "CBMIX", year: 2017, category: "sessions" },
  { title: "Epsilon", producer: "A B & A-B", year: 2020, category: "leaks" },
  { title: "Zeta", producer: "Nick Mira", year: 2020, category: "sessions" },
];

{
  const { windowObj, mountEl, location } = runPeople(sampleTracks);
  const index = windowObj.thwBuildPeopleIndex();
  check("producer credits split on & and , and strip parentheses",
    index.bySlug.get("nick-mira") === "Nick Mira" &&
    index.bySlug.get("dt") === "DT" &&
    index.map.get("Nick Mira").length === 3,
    JSON.stringify([...index.bySlug.entries()]));
  check("slugs resolve names that do not round-trip through title case (DY Krazy, CBMIX)",
    index.bySlug.get("dy-krazy") === "DY Krazy" && index.bySlug.get("cbmix") === "CBMIX");
  check("two names that slugify identically get distinct routes",
    index.bySlug.size === index.producers.length &&
    [...index.bySlug.values()].includes("A B") &&
    [...index.bySlug.values()].includes("A-B"),
    JSON.stringify([...index.bySlug.entries()]));
  check("producers are ordered by track count first",
    index.producers[0] === "Nick Mira", index.producers.join(", "));

  windowObj.thwPeopleRoute("people");
  const idxHtml = mountEl.innerHTML;
  check("the index renders a card per producer with a profile link",
    (idxHtml.match(/class="people-card"/g) || []).length === index.producers.length &&
    idxHtml.includes('href="/people/nick-mira"') &&
    idxHtml.includes('href="/people/dy-krazy"') &&
    idxHtml.includes('href="/people/cbmix"'));
  check("the index shows counts, year range and sample tracks",
    idxHtml.includes('class="people-count"') && idxHtml.includes(">3<") && idxHtml.includes("2018–2020") && idxHtml.includes("Alpha"));
  check("the index footer totals producers and catalogue tracks",
    idxHtml.includes(index.producers.length + " producers") && idxHtml.includes(sampleTracks.length + " tracks in catalogue"));

  windowObj.thwOpenProducer("dy-krazy", false);
  const profHtml = mountEl.innerHTML;
  check("opening a producer updates the URL to /people/<slug>", location.pathname === "/people/dy-krazy", location.pathname);
  check("the profile renders the producer's tracks", profHtml.includes("DY Krazy") && profHtml.includes("Gamma") && profHtml.includes("1 track in the vault"));
  check("profile track rows link through the shared song page",
    profHtml.includes('data-song-title="Gamma"') && profHtml.includes('href="/gamma"'));

  windowObj.thwOpenProducer("nobody-here", false);
  check("an unknown producer slug renders a not-found view with a way back",
    mountEl.innerHTML.includes("Producer not found") && mountEl.innerHTML.includes("data-people-back"));
}

console.log("");
if (failures) {
  console.log(`  ${failures} people page problem(s)\n`);
  process.exit(1);
}
console.log("  people page: all good\n");
