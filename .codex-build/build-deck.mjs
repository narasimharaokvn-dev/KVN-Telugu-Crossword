import fs from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { spawnSync } from "node:child_process";

const artifactToolPath = "C:\\Program Files\\WindowsApps\\OpenAI.CodexPrimaryRuntime.v26-1210-742-0_26.1210.742.0_x64__3k8sg7r9htsxt\\dependencies\\node\\node_modules\\@oai\\artifact-tool\\dist\\artifact_tool.mjs";
const { Presentation, PresentationFile } = await import(pathToFileURL(artifactToolPath).href);

const workspaceDir = "C:\\Users\\naras\\Desktop\\padakosam\\KVN-Telugu-Crossword";
const skillDir = "C:\\Users\\naras\\.codex\\plugins\\cache\\openai-primary-runtime\\presentations\\26.1210.11222\\skills\\presentations";
const buildDir = path.join(workspaceDir, ".codex-build");
const outDir = path.join(workspaceDir, "output");
const draftPath = path.join(buildDir, "birthday-frames-draft.pptx");
const finalPath = path.join(outDir, "Happy-Bday-Nanna-4sec-final.pptx");
const frameDir = "C:\\Users\\naras\\Desktop\\DOWNLOADS";
const frames = [
  "image (1).png",
  "image (2).png",
  "image (3).png",
  "image (4).png",
  "Happy Bday Nanna (2026).png",
  "image.png",
];

await fs.mkdir(buildDir, { recursive: true });
await fs.mkdir(outDir, { recursive: true });
const presentation = Presentation.create({ slideSize: { width: 1208, height: 637 } });

for (const filename of frames) {
  const bytes = await fs.readFile(path.join(frameDir, filename));
  const slide = presentation.slides.add();
  slide.background.fill = "black";
  slide.images.add({
    blob: bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
    contentType: "image/png",
    alt: filename,
    fit: "contain",
    position: { left: 0, top: 0, width: 1208, height: 637 },
  });
}

for (let i = 0; i < presentation.slides.items.length; i++) {
  const png = await presentation.export({ slide: presentation.slides.items[i], format: "png", scale: 1 });
  await fs.writeFile(path.join(buildDir, `slide-${String(i + 1).padStart(2, "0")}.png`), new Uint8Array(await png.arrayBuffer()));
}
await (await PresentationFile.exportPptx(presentation)).save(draftPath);
const timingResult = spawnSync(
  "C:\\Program Files\\WindowsApps\\OpenAI.CodexPrimaryRuntime.v26-1210-742-0_26.1210.742.0_x64__3k8sg7r9htsxt\\dependencies\\python\\python.exe",
  [path.join(buildDir, "set-slide-timings.py"), draftPath],
  { encoding: "utf8" },
);
if (timingResult.status !== 0) throw new Error(timingResult.stderr || timingResult.stdout || "Failed to set slide timings");
console.log(timingResult.stdout.trim());

// The Windows workspace disallows hard links, so adapt the finalizer's atomic
// publication step to an exclusive byte copy for this process.
fs.link = (source, destination) => fs.copyFile(source, destination, 1);
const { finalizePresentation } = await import(pathToFileURL(path.join(skillDir, "container_tools/artifact_tool_utils.mjs")).href);
const finalizerReportPath = path.join(buildDir, "validation-final.json");
const result = await finalizePresentation({
  requestedSlideCount: 6,
  workspaceDir,
  candidatePath: draftPath,
  finalPath,
  pythonExecutable: "C:\\Program Files\\WindowsApps\\OpenAI.CodexPrimaryRuntime.v26-1210-742-0_26.1210.742.0_x64__3k8sg7r9htsxt\\dependencies\\python\\python.exe",
  integrityValidatorPath: path.join(skillDir, "container_tools/inspect_presentation_package_integrity.py"),
  layoutValidatorPath: path.join(skillDir, "container_tools/inspect_presentation_layout_geometry.py"),
  layoutArgs: ["--expected-slide-size-emu", "11506200,6067425", "--validate-bullet-geometry", "--cover-role", "none"],
  coverOmissionRequestQuote: "keeping every frame",
  requiredNativeTableOwnerSlides: [],
  fontPolicy: { basis: "default" },
  verifyArtifactToolImport: true,
  receiptPath: finalizerReportPath,
});
await Promise.all([
  fs.unlink(path.join(outDir, "Happy-Bday-Nanna.pptx")).catch(() => {}),
  fs.unlink(path.join(outDir, "Happy-Bday-Nanna-4sec.pptx")).catch(() => {}),
]);
console.log(JSON.stringify({ finalPath, result }, null, 2));
