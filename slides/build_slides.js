// Build the presentation: node slides/build_slides.js
// Requires: pptxgenjs, react, react-dom, react-icons, sharp (see README).
// Replace the two LINKS below with your real GitHub / Overleaf URLs, then rebuild.
const pptxgen = require("pptxgenjs");
const React = require("react");
const ReactDOMServer = require("react-dom/server");
const sharp = require("sharp");
const fa = require("react-icons/fa");
const path = require("path");
const { applyTheme } = require(process.env.APPLY_THEME || "/mnt/skills/public/pptx/scripts/apply_theme.js");

const LINKS = {
  code: "https://github.com/USERNAME/eeg-eyestate-analysis",
  paper: "https://www.overleaf.com/read/REPLACE-WITH-SHARE-LINK",
};

const THEME = {
  name: "EEG Ink",
  headFontFace: "Cambria",
  bodyFontFace: "Calibri",
  colors: {
    dk1: "1B2430", lt1: "FFFFFF", dk2: "0F1B2D", lt2: "EEF2F6",
    accent1: "D95F0E", accent2: "2B8CBE", accent3: "5B6B80",
    accent4: "0F766E", accent5: "B42318", accent6: "94A3B8",
    hlink: "7CC4F0", folHlink: "A78BFA",
  },
};
const HEX = THEME.colors;

const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE"; // 13.33 x 7.5 in
pres.title = "When 96% Accuracy Means Nothing";
pres.author = "Your Name";
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
const C = pres.SchemeColor;

// ---------- layouts ----------
pres.defineSlideMaster({
  title: "TITLE_DARK",
  background: { color: HEX.dk2 },
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: 0.8, y: 1.55, w: 7.5, h: 2.3, fontSize: 46, bold: true, color: C.background1, align: "left", valign: "top", margin: 0 }, text: "" } },
    { placeholder: { options: { name: "body", type: "body", x: 0.8, y: 3.55, w: 7.2, h: 1.1, fontSize: 20, color: C.background2, align: "left", valign: "top", margin: 0 }, text: "" } },
  ],
});
pres.defineSlideMaster({
  title: "CONTENT",
  background: { color: HEX.lt1 },
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: 0.6, y: 0.4, w: 12.1, h: 0.95, fontSize: 36, bold: true, color: C.text1, align: "left", valign: "middle", margin: 0 }, text: "" } },
    { text: { text: "Leakage-aware EEG eye-state analysis", options: { x: 0.6, y: 7.0, w: 6, h: 0.3, fontSize: 10, color: C.accent3, margin: 0 } } },
  ],
  slideNumber: { x: 12.1, y: 7.0, w: 0.6, h: 0.3, fontSize: 10, color: C.accent3, align: "right" },
});
pres.defineSlideMaster({
  title: "CLOSING_DARK",
  background: { color: HEX.dk2 },
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: 0.8, y: 0.5, w: 11.7, h: 0.95, fontSize: 38, bold: true, color: C.background1, align: "left", valign: "middle", margin: 0 }, text: "" } },
  ],
});

// ---------- helpers ----------
const T = (slide, text, o = {}) => slide.addText(text, { isTextBox: true, margin: 0, ...o });
async function icon(Comp, color, size = 256) {
  const svg = ReactDOMServer.renderToStaticMarkup(React.createElement(Comp, { color: "#" + color, size: String(size) }));
  const png = await sharp(Buffer.from(svg)).png().toBuffer();
  return "image/png;base64," + png.toString("base64");
}
function iconCircle(slide, data, x, y, d, fillScheme, name) {
  slide.addShape(pres.shapes.OVAL, { x, y, w: d, h: d, fill: { color: fillScheme }, line: { color: fillScheme, width: 0 }, objectName: name + " circle" });
  const p = d * 0.26;
  slide.addImage({ data, x: x + p, y: y + p, w: d - 2 * p, h: d - 2 * p, altText: name, objectName: name });
}
function numCircle(slide, n, x, y, d, fillScheme) {
  slide.addShape(pres.shapes.OVAL, { x, y, w: d, h: d, fill: { color: fillScheme }, line: { color: fillScheme, width: 0 }, objectName: "num " + n });
  T(slide, String(n), { x, y, w: d, h: d, fontSize: Math.round(d * 30), bold: true, color: C.background1, align: "center", valign: "middle" });
}
function card(slide, x, y, w, h, name, fill = C.background2) {
  slide.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.12, fill: { color: fill }, line: { color: fill, width: 0 }, objectName: name });
}
function bullets(items, size = 16) {
  return items.map((t, i) => ({ text: t, options: { bullet: true, breakLine: i < items.length - 1, fontSize: size, paraSpaceAfter: 8 } }));
}

(async () => {
  const dim = {};
  for (const f of ["fig_overview", "fig_bandauc", "fig_peri"]) {
    const m = await sharp(path.join(__dirname, f + ".png")).metadata();
    dim[f] = m.width / m.height;
  }
  const I = {
    check: await icon(fa.FaCheckCircle, "FFFFFF"), warn: await icon(fa.FaExclamationTriangle, "FFFFFF"),
    term: await icon(fa.FaTerminal, "FFFFFF"), teach: await icon(fa.FaChalkboardTeacher, "FFFFFF"),
    clip: await icon(fa.FaClipboardCheck, "FFFFFF"), db: await icon(fa.FaDatabase, "FFFFFF"),
    gh: await icon(fa.FaGithub, "FFFFFF"), file: await icon(fa.FaFileAlt, "FFFFFF"),
  };

  // ===== 1. Title =====
  pres.addSection({ title: "Title" });
  let s = pres.addSlide({ masterName: "TITLE_DARK", sectionTitle: "Title" });
  s.addText("When 96% Accuracy Means Nothing", { placeholder: "title" });
  s.addText("A leakage-aware exploration of the Emotiv EPOC eye-state EEG dataset", { placeholder: "body" });
  T(s, "Your Name  |  Institution  |  December 2026", { x: 0.8, y: 5.9, w: 7.5, h: 0.4, fontSize: 14, color: C.accent6 });
  card(s, 8.9, 1.55, 3.8, 4.6, "Headline panel", C.text1);
  T(s, "96.3%", { x: 9.2, y: 1.85, w: 3.2, h: 1.0, fontSize: 54, bold: true, color: C.accent1, fontFace: undefined });
  T(s, "kNN, random 10-fold CV", { x: 9.2, y: 2.85, w: 3.2, h: 0.4, fontSize: 14, color: C.accent6 });
  T(s, "\u2193", { x: 9.2, y: 3.3, w: 3.2, h: 0.6, fontSize: 32, color: C.accent6 });
  T(s, "48.5%", { x: 9.2, y: 3.95, w: 3.2, h: 1.0, fontSize: 54, bold: true, color: C.background1 });
  T(s, "same model, time-aware validation (chance level)", { x: 9.2, y: 4.95, w: 3.2, h: 0.8, fontSize: 14, color: C.accent6 });
  s.addNotes("Open with the contrast: the same kNN model gives 96.3% balanced accuracy with random folds and chance level once validation respects time. The rest of the talk explains why, what the data really contain, and what is useful to share or sell.");

  // ===== 2. Introduction =====
  pres.addSection({ title: "Introduction" });
  s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Introduction" });
  s.addText("A benchmark that looks solved", { placeholder: "title" });
  T(s, bullets([
    "Eye closure drives the posterior alpha rhythm (Berger, 1929): relevant for drowsiness, neurofeedback and artefact handling.",
    "A public single-subject Emotiv EPOC recording is a popular classifier demo; accuracies above 90% are routinely quoted.",
    "But EEG is strongly autocorrelated: random splits put near-duplicate neighbours in both train and test.",
  ], 20), { x: 0.6, y: 1.7, w: 5.6, h: 4.9, color: C.text1, valign: "top" });
  T(s, "Four questions", { x: 6.9, y: 1.6, w: 5.8, h: 0.5, fontSize: 22, bold: true, color: C.accent1 });
  const qs = ["What are the data quality and structure?", "Is there a supportable link between EEG features and eye state?", "How much accuracy survives leakage-aware validation?", "What can be shared or sold from the findings?"];
  qs.forEach((q, i) => {
    const y = 2.3 + i * 1.12;
    card(s, 6.9, y, 5.8, 0.95, "Question card " + (i + 1));
    numCircle(s, i + 1, 7.1, y + 0.2, 0.55, C.accent1);
    T(s, q, { x: 7.9, y, w: 4.6, h: 0.95, fontSize: 16, color: C.text1, valign: "middle" });
  });
  s.addNotes("Frame the problem. The key claim: with only a few long blocks of constant label, random cross-validation measures memorisation of the recording, not generalisation.");

  // ===== 3. Data description =====
  pres.addSection({ title: "Data Description" });
  s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Data Description" });
  s.addText("One subject, 14 channels, 117 seconds", { placeholder: "title" });
  const stats = [["14,980", "samples (rows)"], ["14", "EEG channels (Emotiv EPOC)"], ["\u2248117 s", "at \u2248128 Hz (assumed; no timestamps)"], ["44.9%", "of samples have eyes closed"]];
  stats.forEach(([n, l], i) => {
    const x = 0.6 + i * 3.09;
    card(s, x, 1.6, 2.85, 1.65, "Stat card " + (i + 1));
    T(s, n, { x: x + 0.25, y: 1.7, w: 2.4, h: 0.85, fontSize: 38, bold: true, color: C.accent1, valign: "middle" });
    T(s, l, { x: x + 0.25, y: 2.5, w: 2.45, h: 0.65, fontSize: 14, color: C.text1, valign: "top" });
  });
  T(s, "Channels", { x: 0.6, y: 3.5, w: 3, h: 0.35, fontSize: 16, bold: true, color: C.text1 });
  const chs = ["AF3", "F7", "F3", "FC5", "T7", "P", "O1", "O2", "P8", "T8", "FC6", "F4", "F8", "AF4"];
  chs.forEach((c, i) => {
    const hot = ["P", "O1", "O2"].includes(c);
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 0.6 + i * 0.86, y: 3.95, w: 0.77, h: 0.48, rectRadius: 0.08, fill: { color: hot ? C.accent1 : C.accent3 }, line: { color: hot ? C.accent1 : C.accent3, width: 0 }, objectName: "Chip " + c });
    T(s, c, { x: 0.6 + i * 0.86, y: 3.95, w: 0.77, h: 0.48, fontSize: 14, bold: true, color: C.background1, align: "center", valign: "middle" });
  });
  T(s, "Orange = occipito-parietal channels used for the alpha analysis. Column P is treated as P7.", { x: 0.6, y: 4.5, w: 12.1, h: 0.3, fontSize: 12, color: C.accent3 });
  T(s, bullets([
    "Label eye_state (0 = open, 1 = closed) was added afterwards from video annotation; latency is unknown.",
    "No missing values or duplicates; values sit near 4,000\u20134,700 device units.",
    "Source: Kaggle ppb00x/eeg-neuroheadset; matches the UCI EEG Eye State set (R\u00f6sler & Suendermann, 2013).",
  ], 16), { x: 0.6, y: 5.0, w: 12.1, h: 1.8, color: C.text1, valign: "top" });
  s.addNotes("Emphasise assumptions: 128 Hz is inferred from 14,980 samples over about 117 seconds; the sixth column is called P in the CSV and is treated as P7.");

  // ===== 4. EDA: quality and structure =====
  pres.addSection({ title: "Exploratory Analysis" });
  s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Exploratory Analysis" });
  s.addText("Four corrupt rows, only 24 label segments", { placeholder: "title" });
  const w4 = 8.3, h4 = w4 / dim.fig_overview;
  s.addImage({ path: path.join(__dirname, "fig_overview.png"), x: 0.6, y: 1.6, w: w4, h: h4, altText: "Cleaned O1 signal with eyes open and closed segments shaded, and a bar chart of the 24 segment durations", objectName: "Overview figure" });
  T(s, "Cleaned O1; blue = eyes open, orange = eyes closed. The 24 segments differ strongly in length.", { x: 0.6, y: 1.6 + h4 + 0.15, w: w4, h: 0.5, fontSize: 12, color: C.accent3 });
  const co = [["4", "corrupt rows: values up to 715,897 vs \u22484,500 typical"], ["24", "label segments, 0.16\u201318.8 s long"], ["0.977", "lag-1 autocorrelation: effective n \u2248 177"]];
  co.forEach(([n, l], i) => {
    const y = 1.6 + i * 1.75;
    card(s, 9.2, y, 3.5, 1.55, "Callout " + (i + 1));
    T(s, n, { x: 9.45, y: y + 0.1, w: 3.0, h: 0.7, fontSize: 34, bold: true, color: C.accent1, valign: "middle" });
    T(s, l, { x: 9.45, y: y + 0.8, w: 3.0, h: 0.65, fontSize: 14, color: C.text1, valign: "top" });
  });
  s.addNotes("Quality: four rows contain device glitches, identical for any threshold from 300 to 2000 units; we interpolate them. Structure: the true unit of replication for the label is the segment, n=24, not the 14,980 rows.");

  // ===== 5. EDA: band statistics =====
  s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Exploratory Analysis" });
  s.addText("No band or channel separates the classes", { placeholder: "title" });
  const h5 = 5.15, w5 = h5 * dim.fig_bandauc;
  s.addImage({ path: path.join(__dirname, "fig_bandauc.png"), x: 0.6, y: 1.6, w: w5, h: h5, altText: "Heat map of segment-level AUC for 14 channels by 5 frequency bands; no cell significant", objectName: "Band AUC heatmap" });
  T(s, "0 / 70", { x: 6.9, y: 1.55, w: 5.8, h: 1.1, fontSize: 60, bold: true, color: C.accent1, valign: "middle" });
  T(s, "channel \u00d7 band tests significant at BH q < 0.05 (7 closed vs 12 open segments)", { x: 6.9, y: 2.7, w: 5.8, h: 0.7, fontSize: 16, color: C.text1, valign: "top" });
  T(s, bullets([
    "Alpha AUC < 0.5 in 12 of 14 channels: the opposite of the Berger effect",
    "Delta tends higher with eyes closed (median AUC 0.65), plausibly eyelid and drift",
    "Unit of analysis is the segment, not the 14,980 samples",
  ], 18), { x: 6.9, y: 3.7, w: 5.8, h: 3.0, color: C.text1, valign: "top" });
  s.addNotes("Segment-level Mann-Whitney tests with Benjamini-Hochberg correction. Smallest uncorrected p is 0.036 (P, gamma), q = 0.78. Frontal amplitude shifts have AUC 0.67-0.73 but q = 0.44.");

  // ===== 6. EDA: peri-event =====
  s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Exploratory Analysis" });
  s.addText("Alpha shows no step at the transition", { placeholder: "title" });
  const w6 = 10.6, h6 = w6 / dim.fig_peri;
  s.addImage({ path: path.join(__dirname, "fig_peri.png"), x: (13.333 - w6) / 2, y: 1.5, w: w6, h: h6, altText: "Occipito-parietal alpha power around eyes-open-to-closed and closed-to-open transitions", objectName: "Peri-event figure" });
  const pe = [["13 transitions", "6 open\u2192closed, 7 closed\u2192open (neighbouring segments \u2265 2 s)"], ["\u00b12 dB, no step", "post-minus-pre: +0.3 dB and +0.1 dB"], ["Bump \u22480.5 s before", "label latency? Only a hypothesis with n = 6\u20137"]];
  pe.forEach(([a, b], i) => {
    const x = 0.6 + i * 4.12;
    card(s, x, 5.2, 3.9, 1.5, "Takeaway " + (i + 1));
    T(s, a, { x: x + 0.25, y: 5.3, w: 3.4, h: 0.5, fontSize: 20, bold: true, color: C.accent1, valign: "middle" });
    T(s, b, { x: x + 0.25, y: 5.85, w: 3.45, h: 0.75, fontSize: 14, color: C.text1, valign: "top" });
  });
  s.addNotes("Occipito-parietal channels O1, O2, P; 0.5 s windows; baseline is the mean before the transition. Mean plus or minus standard error across events.");

  // ===== 7. Validation design (native chart) =====
  s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Exploratory Analysis" });
  s.addText("Validation design drives the accuracy", { placeholder: "title" });
  const cats = ["Random 10-fold (leaky)", "Contiguous 10-fold", "Leave-one-segment-out", "LOSO + 5 s buffer"];
  s.addChart(pres.charts.BAR, [
    { name: "LogReg", labels: cats, values: [0.625, 0.361, 0.271, 0.370] },
    { name: "kNN (k=5)", labels: cats, values: [0.963, 0.505, 0.400, 0.485] },
    { name: "Random forest", labels: cats, values: [0.930, 0.512, 0.386, 0.481] },
  ], {
    x: 0.6, y: 1.5, w: 8.2, h: 5.3, barDir: "col", barGrouping: "clustered", barGapWidthPct: 60,
    chartColors: [HEX.accent6, HEX.accent2, HEX.accent1],
    showTitle: true, title: "Balanced accuracy, raw samples (pooled out-of-fold)", titleFontSize: 14, titleColor: HEX.dk1, titleFontFace: "+mn-lt",
    showValue: true, dataLabelPosition: "outEnd", dataLabelFormatCode: "0.00", dataLabelFontSize: 10, dataLabelColor: HEX.dk1, dataLabelFontFace: "+mn-lt",
    showLegend: true, legendPos: "b", legendFontSize: 12, legendColor: HEX.dk1, legendFontFace: "+mn-lt",
    valAxisMinVal: 0, valAxisMaxVal: 1.05, valAxisMajorUnit: 0.25, valAxisLabelFontSize: 11, valAxisLabelColor: HEX.accent3, valAxisLabelFontFace: "+mn-lt", valAxisLabelFormatCode: "0.00",
    valGridLine: { color: "D5DCE4", size: 0.5 }, catGridLine: { style: "none" },
    catAxisLabelFontSize: 11, catAxisLabelColor: HEX.dk1, catAxisLabelFontFace: "+mn-lt",
  });
  card(s, 9.1, 1.6, 3.6, 1.55, "Callout kNN");
  T(s, "96.3% \u2192 48.5%", { x: 9.3, y: 1.7, w: 3.3, h: 0.7, fontSize: 28, bold: true, color: C.accent1, valign: "middle" });
  T(s, "kNN, random folds vs buffered LOSO", { x: 9.3, y: 2.45, w: 3.2, h: 0.6, fontSize: 14, color: C.text1, valign: "top" });
  card(s, 9.1, 3.35, 3.6, 1.55, "Callout RF");
  T(s, "93.0% \u2192 48.1%", { x: 9.3, y: 3.45, w: 3.3, h: 0.7, fontSize: 28, bold: true, color: C.accent1, valign: "middle" });
  T(s, "random forest, same comparison", { x: 9.3, y: 4.2, w: 3.2, h: 0.6, fontSize: 14, color: C.text1, valign: "top" });
  T(s, "Below 50% under LOSO is a known bias: every held-out segment holds a single class. Next: compare with a permutation null.", { x: 9.1, y: 5.15, w: 3.6, h: 1.6, fontSize: 14, color: C.accent3, valign: "top" });
  s.addNotes("Four validation schemes. Random 10-fold lets neighbouring samples, a few milliseconds apart, appear in train and test. Contiguous folds, leave-one-segment-out (LOSO) and LOSO with a 5-second buffer remove that leakage.");

  // ===== 8. Permutation null (native table) =====
  s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Exploratory Analysis" });
  s.addText("Only chance level against a proper null", { placeholder: "title" });
  const hd = (t) => ({ text: t, options: { bold: true, color: HEX.lt1, fill: { color: HEX.dk1 }, align: "center", valign: "middle", fontSize: 14 } });
  const cell = (t, o = {}) => ({ text: t, options: { align: "center", valign: "middle", fontSize: 14, color: HEX.dk1, ...o } });
  const rows = [
    ["Raw", "LogReg", ".370", ".427", ".63"], ["Raw", "kNN", ".485", ".449", ".27"],
    ["Spectral", "LogReg", ".571", ".441", ".025"], ["Spectral", "kNN", ".456", ".425", ".32"],
    ["Alpha only", "LogReg", ".370", ".425", ".84"], ["Alpha only", "kNN", ".501", ".426", ".045"],
  ];
  const tbl = [[hd("Features"), hd("Model"), hd("Observed"), hd("Null mean"), hd("p (upper)")]];
  rows.forEach((r, i) => {
    const sig = parseFloat(r[4]) < 0.05;
    tbl.push(r.map((v, j) => cell(v, { fill: { color: i % 2 ? HEX.lt1 : HEX.lt2 }, bold: sig && j === 4, color: sig && j === 4 ? HEX.accent1 : HEX.dk1 })));
  });
  s.addTable(tbl, { x: 0.6, y: 1.6, w: 7.9, colW: [1.7, 1.4, 1.5, 1.6, 1.7], rowH: 0.58, border: { type: "solid", pt: 0.5, color: "D5DCE4" }, fontSize: 14 });
  T(s, "Balanced accuracy, buffered leave-one-segment-out. p is upper-tail and uncorrected; 50 (raw) or 200 permutations of segment labels.", { x: 0.6, y: 5.85, w: 7.9, h: 0.7, fontSize: 12, color: C.accent3, valign: "top" });
  card(s, 9.0, 1.6, 3.7, 2.25, "Callout null");
  T(s, "43\u201345%", { x: 9.25, y: 1.75, w: 3.3, h: 0.9, fontSize: 40, bold: true, color: C.accent1, valign: "middle" });
  T(s, "mean of the null, not 50%: the scheme itself is biased downward", { x: 9.25, y: 2.7, w: 3.25, h: 1.0, fontSize: 14, color: C.text1, valign: "top" });
  card(s, 9.0, 4.1, 3.7, 2.45, "Callout Bonferroni");
  T(s, "2 of 6", { x: 9.25, y: 4.25, w: 3.3, h: 0.9, fontSize: 40, bold: true, color: C.accent1, valign: "middle" });
  T(s, "nominal p < 0.05; none survives Bonferroni (\u03b1 = 0.0083)", { x: 9.25, y: 5.2, w: 3.25, h: 1.2, fontSize: 14, color: C.text1, valign: "top" });
  s.addNotes("Labels are shuffled between segments with class counts preserved, then the same buffered LOSO is repeated. The random forest was excluded from the permutation test for computing cost.");

  // ===== 9. Discussion: interpretation =====
  pres.addSection({ title: "Discussion" });
  s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Discussion" });
  s.addText("What the evidence does and does not say", { placeholder: "title" });
  const cols = [
    { x: 0.6, fill: C.accent4, ic: I.check, name: "Supports", head: "What the evidence supports", items: [
      "Apparent predictability is a property of random-split validation",
      "Lag-1 autocorrelation 0.98 and label persistence 0.998 make random k-fold a near-identity lookup",
      "With whole segments held out, no model beats a permutation null after correction",
      "No reliable amplitude or band-power effect across the 24 segments",
    ] },
    { x: 6.78, fill: C.accent1, ic: I.warn, name: "Caution", head: "What it does not show", items: [
      "Absence of evidence is not evidence of absence: 7\u201312 segments per class means low power",
      "One subject, one 117 s session, consumer-grade headset",
      "Label latency is unknown; 128 Hz and P = P7 are assumptions",
      "Why alpha is absent (placement, reference, light, task, timing) cannot be resolved here",
    ] },
  ];
  cols.forEach((c) => {
    card(s, c.x, 1.6, 5.95, 5.15, c.name + " card");
    iconCircle(s, c.ic, c.x + 0.3, 1.85, 0.6, c.fill, c.name + " icon");
    T(s, c.head, { x: c.x + 1.1, y: 1.85, w: 4.6, h: 0.6, fontSize: 22, bold: true, color: C.text1, valign: "middle" });
    T(s, bullets(c.items, 18), { x: c.x + 0.35, y: 2.75, w: 5.3, h: 3.85, color: C.text1, valign: "top" });
  });
  s.addNotes("Be explicit about the limits. The honest conclusion is that this recording cannot support claims about eye-state decoding, not that eye state is undecodable from EEG.");

  // ===== 10. Discussion: share or sell =====
  s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Discussion" });
  s.addText("What can be shared or sold", { placeholder: "title" });
  const prods = [
    { name: "Leakage Audit CLI", ic: I.term, tag: "SHARE", who: "Students, benchmark curators, reviewers, BCI start-ups", val: "7-second report: corrupt rows, segments, effective n, leakage gap (47.8 points here)", lim: "Heuristic; needs time-ordered rows; kNN proxy" },
    { name: "Teaching module", ic: I.teach, tag: "SHARE", who: "ML and biosignal courses", val: "10-minute demo of leakage and permutation nulls on real data", lim: "One dataset; adapt for other modalities" },
    { name: "Validation-as-a-service", ic: I.clip, tag: "SELL", who: "Neurotech teams claiming eye-state or drowsiness detection", val: "Independent segment-aware CV, null and QC report before investor or regulatory review", lim: "Needs raw time-ordered data; not clinical validation" },
    { name: "\u201cEye-state v2\u201d protocol", ic: I.db, tag: "SELL", who: "Dataset creators, consortia", val: "Multi-subject, time-stamped, many short alternating blocks, measured label latency", lim: "Recruitment and ethics cost; low-density hardware" },
  ];
  prods.forEach((p, i) => {
    const x = 0.6 + (i % 2) * 6.18, y = 1.55 + Math.floor(i / 2) * 2.75;
    card(s, x, y, 5.95, 2.55, "Product card " + (i + 1));
    iconCircle(s, p.ic, x + 0.25, y + 0.2, 0.55, C.accent3, p.name);
    T(s, p.name, { x: x + 0.95, y: y + 0.2, w: 3.6, h: 0.55, fontSize: 18, bold: true, color: C.text1, valign: "middle" });
    const tagFill = p.tag === "SELL" ? C.accent1 : C.accent4;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: x + 4.85, y: y + 0.3, w: 0.85, h: 0.36, rectRadius: 0.18, fill: { color: tagFill }, line: { color: tagFill, width: 0 }, objectName: "Tag " + p.tag });
    T(s, p.tag, { x: x + 4.85, y: y + 0.3, w: 0.85, h: 0.36, fontSize: 12, bold: true, color: C.background1, align: "center", valign: "middle" });
    T(s, [
      { text: "For: ", options: { bold: true, color: C.accent3 } }, { text: p.who, options: { breakLine: true } },
      { text: "Value: ", options: { bold: true, color: C.accent3 } }, { text: p.val, options: { breakLine: true } },
      { text: "Limits: ", options: { bold: true, color: C.accent3 } }, { text: p.lim },
    ], { x: x + 0.3, y: y + 0.88, w: 5.4, h: 1.6, fontSize: 14, color: C.text1, valign: "top", paraSpaceAfter: 4 });
  });
  s.addNotes("Share: the open-source audit and the teaching module have immediate value to practitioners. Sell: an audit report and a collection-protocol design are plausible paid services for organisations that must defend accuracy claims.");

  // ===== 11. Conclusion =====
  pres.addSection({ title: "Conclusion" });
  s = pres.addSlide({ masterName: "CLOSING_DARK", sectionTitle: "Conclusion" });
  s.addText("Conclusion: treat 96% as a warning", { placeholder: "title" });
  const tk = [["Data", "4 corrupt rows and only 24 label segments; effective n \u2248 177 of 14,980."], ["Signal", "0 of 70 band-power effects survive correction; alpha does not rise with eyes closed."], ["Validation", "96.3% falls to 48.5% once time is respected, indistinguishable from a permutation null."]];
  tk.forEach(([h, b], i) => {
    const y = 1.75 + i * 1.3;
    card(s, 0.8, y, 11.7, 1.1, "Takeaway " + (i + 1), C.text1);
    numCircle(s, i + 1, 1.05, y + 0.25, 0.6, C.accent1);
    T(s, h, { x: 1.95, y, w: 2.0, h: 1.1, fontSize: 20, bold: true, color: C.accent1, valign: "middle" });
    T(s, b, { x: 4.0, y, w: 8.2, h: 1.1, fontSize: 18, color: C.background1, valign: "middle" });
  });
  T(s, [{ text: "Next: ", options: { bold: true, color: C.accent1 } }, { text: "validate the audit on more EEG corpora; collect multi-subject data with measured label latency; evaluate subject-independent models with proper nulls.", options: { color: C.background2 } }], { x: 0.8, y: 5.75, w: 11.7, h: 1.0, fontSize: 16, valign: "top" });
  s.addNotes("The dataset is better suited as a cautionary teaching example and a test case for leakage detection than as evidence of reliable eye-state decoding.");

  // ===== 12. Links =====
  s = pres.addSlide({ masterName: "CLOSING_DARK", sectionTitle: "Conclusion" });
  s.addText("Code and paper", { placeholder: "title" });
  const lk = [
    { ic: I.gh, head: "Code: GitHub repository", text: LINKS.code.replace("https://", ""), url: LINKS.code, y: 1.8 },
    { ic: I.file, head: "Paper: IEEE template on Overleaf", text: LINKS.paper.replace("https://", ""), url: LINKS.paper, y: 3.5 },
  ];
  lk.forEach((l) => {
    card(s, 0.8, l.y, 11.7, 1.4, "Link card " + l.head, C.text1);
    iconCircle(s, l.ic, 1.1, l.y + 0.3, 0.8, C.accent1, l.head);
    T(s, l.head, { x: 2.2, y: l.y + 0.2, w: 9.8, h: 0.5, fontSize: 20, bold: true, color: C.background1, valign: "middle" });
    T(s, l.text, { x: 2.2, y: l.y + 0.75, w: 9.8, h: 0.45, fontSize: 18, color: HEX.hlink, hyperlink: { url: l.url, tooltip: l.head }, valign: "middle" });
  });
  T(s, [{ text: "Reproduce: ", options: { bold: true, color: C.accent1 } }, { text: "pip install -r requirements.txt, then make all (about 10 minutes on one CPU core). Audit tool: python -m eeg_eyestate.audit data.csv", options: { color: C.background2 } }], { x: 0.8, y: 5.35, w: 11.7, h: 1.0, fontSize: 16, valign: "top" });
  s.addNotes("Replace the two placeholder links (LINKS in slides/build_slides.js) with the final GitHub repository and the Overleaf read-only share link, then rebuild, or edit the hyperlinks directly in PowerPoint.");

  const out = path.join(__dirname, "eeg-eyestate-slides.pptx");
  await pres.writeFile({ fileName: out });
  await applyTheme(out, THEME);
  console.log("written", out);
})();
