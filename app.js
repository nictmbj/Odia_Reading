const BOY_VOICES = [
  { name: "Aarav (Calm School Boy)", pitch: 1.05, rate: 0.85 },
  { name: "Rohan (Energetic Teen Boy)", pitch: 1.12, rate: 0.92 },
  { name: "Subham (Clear Narrator Boy)", pitch: 0.98, rate: 0.82 },
  { name: "Deepak (Deep Youth Boy)", pitch: 0.88, rate: 0.84 },
  { name: "Kiran (Soft-Spoken Boy)", pitch: 1.15, rate: 0.80 },
  { name: "Bikash (Steady Study Boy)", pitch: 0.94, rate: 0.88 }
];

const SAMPLE_ODIA_320 = `ଓଡ଼ିଶା ଭାରତର ପୂର୍ବ ଉପକୂଳରେ ଅବସ୍ଥିତ ଏକ ସୁନ୍ଦର ଏବଂ ସାଂସ୍କୃତିକ ଦୃଷ୍ଟିରୁ ସମୃଦ୍ଧ ରାଜ୍ୟ। ଏହାର ରାଜଧାନୀ ଭୁବନେଶ୍ୱରକୁ ମନ୍ଦିର ମାଳିନୀ ସହର ବୋଲି କୁହାଯାଏ। ଓଡ଼ିଆ ଭାଷା ହେଉଛି ଭାରତର ଏକ ଶାସ୍ତ୍ରୀୟ ଭାଷା, ଯାହାର ଇତିହାସ ବହୁତ ପ୍ରାଚୀନ। ପ୍ରତିଦିନ ଛାତ୍ରଛାତ୍ରୀମାନେ ବିଦ୍ୟାଳୟ ଏବଂ ମହାବିଦ୍ୟାଳୟରେ ଓଡ଼ିଆ ସାହିତ୍ୟ, ବିଜ୍ଞାନ ଏବଂ କମ୍ପ୍ୟୁଟର ଶିକ研ା ଅଧ୍ୟୟନ କରନ୍ତି। `.repeat(6).trim();

const dropZone = document.getElementById("dropZone");
const fileInput = document.getElementById("fileInput");
const fileNameEl = document.getElementById("fileName");
const loadSampleBtn = document.getElementById("loadSampleBtn");
const voiceSelect = document.getElementById("voiceSelect");
const sysVoiceInfo = document.getElementById("sysVoiceInfo");
const odiaText = document.getElementById("odiaText");
const wordCountEl = document.getElementById("wordCount");
const estDurationEl = document.getElementById("estDuration");
const playBtn = document.getElementById("playBtn");
const stopBtn = document.getElementById("stopBtn");
const recordBtn = document.getElementById("recordBtn");
const recStatus = document.getElementById("recStatus");
const canvas = document.getElementById("videoCanvas");
const ctx = canvas.getContext("2d");

let systemVoices = [];
let isSpeaking = false;
let mediaRecorder = null;
let recordedChunks = [];

function loadVoices() {
  systemVoices = window.speechSynthesis.getVoices();
  const odiaOrIndian = systemVoices.find(
    (v) => v.lang.toLowerCase().startsWith("or") || v.lang.toLowerCase().includes("in")
  );
  sysVoiceInfo.textContent = odiaOrIndian
    ? `System Voice: ${odiaOrIndian.name} (${odiaOrIndian.lang})`
    : "Using browser default voice with Boy Student pitch/rate.";
}

if ("speechSynthesis" in window) {
  loadVoices();
  window.speechSynthesis.onvoiceschanged = loadVoices;
}

function updateStats() {
  const words = odiaText.value.trim() ? odiaText.value.trim().split(/\s+/).length : 0;
  const profile = BOY_VOICES[Number(voiceSelect.value)];
  const wpm = 105 * profile.rate;
  const totalSec = Math.round((words / wpm) * 60);
  const mins = Math.floor(totalSec / 60);
  const secs = String(totalSec % 60).padStart(2, "0");

  wordCountEl.textContent = `${words} words`;
  estDurationEl.textContent = `Est. ${mins}:${secs}`;
  drawVideoFrame(odiaText.value.slice(0, 180) || "Upload an Odia document to begin...", 0);
}

function drawVideoFrame(sentence, progressPct) {
  ctx.fillStyle = "#0f0d1a";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = "#5b3df5";
  ctx.fillRect(0, 0, canvas.width, 10);

  const profile = BOY_VOICES[Number(voiceSelect.value)];
  ctx.fillStyle = "#a78bfa";
  ctx.font = "bold 24px system-ui, sans-serif";
  ctx.fillText(`Voice: ${profile.name}`, 60, 70);

  ctx.fillStyle = "#ffffff";
  ctx.font = "34px 'Noto Sans Oriya', system-ui, sans-serif";
  const words = sentence.split(/\s+/);
  let line = "";
  let y = 190;
  for (const w of words) {
    const test = line + w + " ";
    if (ctx.measureText(test).width > 1140) {
      ctx.fillText(line, 60, y);
      line = w + " ";
      y += 54;
      if (y > 600) break;
    } else {
      line = test;
    }
  }
  if (y <= 600) ctx.fillText(line, 60, y);

  ctx.fillStyle = "rgba(255,255,255,0.15)";
  ctx.fillRect(60, 660, 1160, 12);
  ctx.fillStyle = "#5b3df5";
  ctx.fillRect(60, 660, 1160 * Math.min(1, progressPct), 12);
}

function speakText(onDone) {
  const text = odiaText.value.trim();
  if (!text) {
    alert("Please upload an Odia document or enter Odia text first.");
    return;
  }

  window.speechSynthesis.cancel();
  const sentences = text.split(/(?<=[।.!?])\s+/);
  const profile = BOY_VOICES[Number(voiceSelect.value)];
  const preferredVoice = systemVoices.find(
    (v) => v.lang.toLowerCase().startsWith("or") || v.lang.toLowerCase().includes("in")
  );

  let idx = 0;
  isSpeaking = true;
  playBtn.disabled = true;
  stopBtn.disabled = false;

  function nextSentence() {
    if (!isSpeaking || idx >= sentences.length) {
      isSpeaking = false;
      playBtn.disabled = false;
      stopBtn.disabled = true;
      recStatus.textContent = "Completed";
      if (onDone) onDone();
      return;
    }

    const s = sentences[idx];
    drawVideoFrame(s, (idx + 1) / sentences.length);
    const utter = new SpeechSynthesisUtterance(s);
    if (preferredVoice) utter.voice = preferredVoice;
    utter.lang = "or-IN";
    utter.pitch = profile.pitch;
    utter.rate = profile.rate;

    utter.onend = () => {
      idx++;
      nextSentence();
    };
    utter.onerror = () => {
      idx++;
      nextSentence();
    };
    window.speechSynthesis.speak(utter);
  }

  nextSentence();
}

playBtn.addEventListener("click", () => {
  recStatus.textContent = "Reading Aloud...";
  speakText();
});

stopBtn.addEventListener("click", () => {
  isSpeaking = false;
  window.speechSynthesis.cancel();
  playBtn.disabled = false;
  stopBtn.disabled = true;
  if (mediaRecorder && mediaRecorder.state === "recording") {
    mediaRecorder.stop();
  }
  recStatus.textContent = "Stopped";
});

recordBtn.addEventListener("click", () => {
  if (!odiaText.value.trim()) {
    alert("Please upload an Odia document or enter Odia text first.");
    return;
  }

  const stream = canvas.captureStream(30);
  recordedChunks = [];
  mediaRecorder = new MediaRecorder(stream, { mimeType: "video/webm" });

  mediaRecorder.ondataavailable = (e) => {
    if (e.data.size > 0) recordedChunks.push(e.data);
  };

  mediaRecorder.onstop = () => {
    const blob = new Blob(recordedChunks, { type: "video/webm" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "odia-boy-reading.webm";
    a.click();
    URL.revokeObjectURL(url);
    recordBtn.disabled = false;
    recStatus.textContent = "Video Downloaded!";
  };

  recordBtn.disabled = true;
  recStatus.textContent = "Recording Video...";
  mediaRecorder.start();

  speakText(() => {
    if (mediaRecorder && mediaRecorder.state === "recording") {
      mediaRecorder.stop();
    }
  });
});

async function handleFile(file) {
  if (!file) return;
  fileNameEl.textContent = `Loaded: ${file.name}`;
  if (file.name.toLowerCase().endsWith(".docx")) {
    const buf = await file.arrayBuffer();
    const res = await mammoth.extractRawText({ arrayBuffer: buf });
    odiaText.value = res.value.trim();
  } else {
    odiaText.value = await file.text();
  }
  updateStats();
}

dropZone.addEventListener("click", () => fileInput.click());
fileInput.addEventListener("change", (e) => handleFile(e.target.files[0]));
dropZone.addEventListener("dragover", (e) => { e.preventDefault(); dropZone.classList.add("dragover"); });
dropZone.addEventListener("dragleave", () => dropZone.classList.remove("dragover"));
dropZone.addEventListener("drop", (e) => {
  e.preventDefault();
  dropZone.classList.remove("dragover");
  handleFile(e.dataTransfer.files[0]);
});

loadSampleBtn.addEventListener("click", () => {
  odiaText.value = SAMPLE_ODIA_320;
  updateStats();
});

[odiaText, voiceSelect].forEach((el) => {
  el.addEventListener("input", updateStats);
  el.addEventListener("change", updateStats);
});

updateStats();
