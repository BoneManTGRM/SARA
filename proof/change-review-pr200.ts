// Observations for PR #200. Only the fixtures and successful control are
// assertions. Re-run after fixes to see whether the observed limits change.
import assert from "node:assert/strict";
import { Script } from "node:vm";
import { reportInput } from "../src/project-report.ts";
import { evidenceId, projectView } from "../src/second-brain.ts";
import { secondBrainWorkspace } from "../src/second-brain-ui.ts";

const now = new Date("2026-09-20T00:00:00Z");
const fixture = (index: number) => ({
  title: "Example " + index, findingId: "XYZ" + index, text: "Synthetic claim " + index,
  source: "https://example.com", observedAt: new Date(+now - (11 - index) * 86400000).toISOString(),
});
function record(fields: Record<string, unknown>) {
  const input = reportInput(fields, now.toISOString());
  return { ...input, id: evidenceId(input) };
}
const rows = Array.from({ length: 11 }, (_, i) => record({ project: "sara", ...fixture(i) }));
const oldest = rows[0]!;
const search = [10, 11].map(count => {
  const view = projectView(rows.slice(0, count), "sara", "XYZ0", now);
  assert.deepEqual(view.records.map(item => item.id), [oldest.id]);
  return { count, hits: view.totalMatching, briefs: view.reportWork.items.length,
    omitted: view.reportWork.omitted, offersOldest: view.reportWork.items.some(item => item.id === oldest.id) };
});

// Run the shipped workspace script. DOM, transport and download are in memory.
class Element {
  value = "";
  textContent = "";
  disabled = false;
  children: Element[] = [];
  handlers = new Map<string, () => Promise<void> | void>();
  addEventListener(type: string, handler: () => Promise<void> | void) { this.handlers.set(type, handler); }
  append(...items: Element[]) { this.children.push(...items); }
  replaceChildren(...items: Element[]) { this.children = items; }
  focus() {}
  click() {} // No browser download. Inspect the in-memory blob only.
  fire(type: string) {
    const handler = this.handlers.get(type);
    assert.ok(handler);
    return handler();
  }
}
const html = secondBrainWorkspace("<html><head></head><body><main></main></body></html>");
const source = html.match(/<script>([\s\S]*)<\/script>/)![1];
// Candidate only in this VM. Invalidate the old selection before a refresh
// can fail, even if the previous report is no longer in the current view.
const trigger = "async function refresh(){const ticket=++epoch;";
assert.equal(source.split(trigger).length, 2);
const candidate = source.replace(trigger, trigger +
  "el('brain-repair-brief').value='';el('brain-repair-copy').disabled=true;el('brain-repair-export').disabled=true;");

async function saveAndRefresh(script: Script, refresh: 200 | 500) {
  const elements = new Map<string, Element>();
  function get(id: string) {
    if (!elements.has(id)) elements.set(id, new Element());
    return elements.get(id)!;
  }
  get("brain-project").value = "sara";
  const initial = projectView([oldest], "sara", "", now);
  const previous = initial.reportWork.items[0]!.brief;
  const requests: string[] = [];
  const downloads: Blob[] = [];
  let current = initial;
  const created: Element[] = [];
  script.runInNewContext({
    document: {
      body: { dataset: { owner: "connected" } }, getElementById: get, querySelectorAll: () => [],
      createElement: () => { const el = new Element(); created.push(el); return el; },
    },
    Option: class {}, MutationObserver: class { observe() {} },
    sessionStorage: { getItem: () => "synthetic" },
    Blob, URL: { createObjectURL(blob: Blob) { downloads.push(blob); return "memory://example"; } },
    setTimeout() {},
    async fetch(path: string, init: RequestInit) {
      if (path === "/api/second-brain/status") return Response.json({ obligations: [], recentImports: [] });
      if (path === "/api/second-brain/reports" && init.method === "POST") {
        const correction = record(JSON.parse(String(init.body)));
        current = projectView([oldest, correction], "sara", "", now);
        requests.push("POST 201");
        return Response.json(correction, { status: 201 });
      }
      if (path.startsWith("/api/second-brain/brief?project=sara") && init.method === "GET") {
        const status = current === initial ? 200 : refresh;
        requests.push("GET " + status);
        return Response.json(status === 200 ? current : {}, { status });
      }
      requests.push("unexpected");
      return Response.json({}, { status: 400 });
    },
  }, { timeout: 1000 });

  await get("brain-search").fire("submit");
  const prepare = created.find(el => el.textContent === "Prepare repair brief");
  assert.ok(prepare);
  await prepare.fire("click");
  const brief = get("brain-repair-brief"), download = get("brain-repair-export");
  assert.equal(brief.value, previous);
  assert.equal(download.disabled, false);
  for (const [key, value] of Object.entries(fixture(1))) get("brain-report-" + key).value = value;
  get("brain-report-related").value = oldest.id;
  get("brain-report-relation").value = "supersedes";
  await get("brain-report-capture").fire("submit");
  assert.deepEqual(requests, ["GET 200", "POST 201", "GET " + refresh]);
  assert.ok(current.history.some(item => item.id === oldest.id && item.superseded));
  assert.equal(current.reportWork.items.length, 1);
  assert.notEqual(current.reportWork.items[0]!.id, oldest.id);
  if (refresh === 200) {
    assert.equal(brief.value, "");
    assert.equal(download.disabled, true);
  }
  if (!download.disabled) await download.fire("click");
  return { requests, previousSelected: brief.value === previous, exportEnabled: !download.disabled,
    previousBlob: (await downloads[0]?.text()) === previous, copyEnabled: !get("brain-repair-copy").disabled };
}

async function compare(code: string) {
  const script = new Script(code);
  return { control: await saveAndRefresh(script, 200), interrupted: await saveAndRefresh(script, 500) };
}
const baseline = await compare(source);
const trial = await compare(candidate);
assert.deepEqual(trial.control, baseline.control);
assert.deepEqual(trial.interrupted, { ...trial.control, requests: ["GET 200", "POST 201", "GET 500"] });
console.log(JSON.stringify({ search, baseline, trial }, null, 2));
