import { readFileSync } from "node:fs";

const asset = (file: string) => new URL("./agent-studio/" + file, import.meta.url);
export const studioAsset = () => readFileSync(asset("deck.png"));

/** The original workspace, authentication modal and links stay mounted.
 * There is no review data in this public shell. */
export function studioDashboard(html: string) {
  const read = (file: string) => readFileSync(asset(file), "utf8");
  const scripts = ["crew", "skyline", "sara", "network", "report", "inspector-frame", "inspector", "playback", "studio"]
    .map(name => read(name + ".js")).join("\n");
  return html
    .replace("<title>SARA // Owner Command Center</title>", "<title>SARA · Agent studio</title>")
    .replace("</head>", () => "<style>" + read("studio.css") + read("inspector.css") + read("report.css") + "</style></head>")
    .replace('<body data-owner="locked">', () =>
      '<body data-owner="locked" data-page="studio">' + read("studio.html").replace("<!-- stage -->", () => read("stage.html")))
    .replace("</body>", () => "<script>(()=>{\n" + scripts + "\n})();</script></body>");
}
