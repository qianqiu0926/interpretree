const chatLog = document.querySelector("#aiChatLog");
const chatInput = document.querySelector("#aiChatInput");
const chatMode = document.querySelector("#aiChatMode");
const sendButton = document.querySelector("#aiSendButton");
const sendTranscriptButton = document.querySelector("#sendTranscriptButton");
const promptButton = document.querySelector("#aiPromptButton");
const speakButton = document.querySelector("#aiSpeakButton");
const listenButton = document.querySelector("#aiListenButton");
const statusLine = document.querySelector("#aiStatusLine");
const providerStatus = document.querySelector("#providerStatus");
const sourceText = document.querySelector("#sourceText");
const recordButton = document.querySelector("#recordButton");
const recordTimer = document.querySelector("#recordTimer");
const materialUpload = document.querySelector("#materialUpload");
const uploadStatus = document.querySelector("#uploadStatus");
const historyBody = document.querySelector("#historyBody");
const exportReportButton = document.querySelector("#exportReportButton");
const taskBuilderNote = document.querySelector("#taskBuilderNote");

const messages = [];
let latestAssistantText = "";
let recognition = null;
let seconds = 0;
let recordInterval = null;

const modeContent = {
  "zh-zh": {
    mode: "zh-zh",
    label: "中中源语重述",
    source: "随着技术发展，学习者不仅需要掌握工具，更需要理解如何批判性地使用工具。",
    prompt: "技术不断发展，学生不能只会用工具，也要知道怎样理性判断和使用工具。"
  },
  "zh-en": {
    mode: "zh-en",
    label: "中英重述 / 中译英",
    source: "未来三年，人工智能将在教育领域发挥更重要的作用，尤其是在个性化学习和实时反馈方面。",
    prompt: "In the next years, AI will be more important in education, especially for personalized learning and feedback."
  },
  "en-en": {
    mode: "en-en",
    label: "英英源语重述",
    source: "Effective interpreting requires not only bilingual knowledge, but also memory, reformulation, and quick decision-making.",
    prompt: "Good interpreting needs language ability, memory, rephrasing skills, and fast decisions."
  },
  "live-zh-en": {
    mode: "zh-en",
    label: "中译英",
    source: "在当前的全球经济环境下，供应链的韧性成为了企业生存的关键。",
    prompt: "In the current global economic environment, supply chain resilience has become the key to business survival."
  },
  "en-zh": {
    mode: "en-zh",
    label: "英译中",
    source: "AI tools can support language learners, but they cannot replace deliberate practice and human judgment.",
    prompt: "AI 工具可以支持语言学习者，但不能替代刻意练习和人的判断。"
  }
};

function setStatus(text) {
  statusLine.textContent = text;
}

function setProviderStatus(text, state = "normal") {
  providerStatus.textContent = text;
  providerStatus.classList.toggle("live", state === "live");
}

function appendMessage(role, text) {
  const item = document.createElement("div");
  item.className = `ai-message ${role}`;
  item.innerHTML = `<span>${role === "user" ? "学生" : "AI 教练"}</span><p></p>`;
  item.querySelector("p").textContent = text;
  chatLog.appendChild(item);
  chatLog.scrollTop = chatLog.scrollHeight;
}

function localCoachReply(content, mode) {
  const isEnglishMode = mode.includes("en");
  const hasTime = /three years|未来三年|next three years/i.test(content);
  const hasRealtime = /real[- ]time feedback|实时反馈/i.test(content);
  const hasRole = /play .*role|发挥.*作用/i.test(content);
  const score = 76 + (hasTime ? 7 : 0) + (hasRealtime ? 6 : 0) + (hasRole ? 5 : 0);

  if (/生成.*题|训练题|practice/i.test(content)) {
    return [
      "本地演示题：",
      "",
      isEnglishMode
        ? "源语：近年来，越来越多高校开始把 AI 工具纳入语言学习，但教师仍需要帮助学生建立判断标准。"
        : "Source: In recent years, more universities have introduced AI tools into language learning, but teachers still need to help students build sound judgment.",
      "",
      "训练目标：保留时间范围、主体变化和转折关系；输出时避免逐词翻译，优先保证意义完整。"
    ].join("\n");
  }

  return [
    `总分：${Math.min(score, 94)}/100`,
    "",
    "主要反馈：",
    hasTime ? "1. 时间范围保留较好。" : "1. 建议补充明确时间范围，例如 “over the next three years”。",
    hasRealtime ? "2. “实时反馈”术语稳定。" : "2. “实时反馈”建议固定为 “real-time feedback”。",
    hasRole ? "3. 动词搭配自然。" : "3. “发挥更重要作用”可译为 “play a more important role”。",
    "",
    "优化版本：",
    "Over the next three years, AI will play a more important role in education, especially in personalized learning and real-time feedback.",
    "",
    "下一题建议：继续练习“数字 + 限定词 + 抽象名词”的中英转换。"
  ].join("\n");
}

function addHistory(mode, material, score, issue) {
  if (!historyBody) return;
  const row = document.createElement("tr");
  row.innerHTML = `<td></td><td></td><td></td><td></td>`;
  row.children[0].textContent = mode;
  row.children[1].textContent = material;
  row.children[2].textContent = String(score);
  row.children[3].textContent = issue;
  historyBody.prepend(row);
}

async function sendToCoach(text) {
  const content = text.trim();
  if (!content) return;

  appendMessage("user", content);
  messages.push({ role: "user", content });
  setStatus("AI 正在分析...");
  setProviderStatus("Connecting", "live");
  sendButton.disabled = true;
  if (sendTranscriptButton) sendTranscriptButton.disabled = true;

  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mode: chatMode.value,
        text: content,
        history: messages.slice(-8)
      })
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.detail || data.error || "AI 对话失败");
    }

    latestAssistantText = data.reply || "我已收到。";
    appendMessage("assistant", latestAssistantText);
    messages.push({ role: "assistant", content: latestAssistantText });
    addHistory(chatMode.options[chatMode.selectedIndex].textContent, "AI 实时反馈", 88, "查看反馈详情");
    setStatus("Minimax 反馈已生成，可以点击朗读。");
    setProviderStatus("Minimax live", "live");
  } catch (error) {
    latestAssistantText = localCoachReply(content, chatMode.value);
    appendMessage("assistant", `${latestAssistantText}\n\n提示：Minimax 暂未连通，当前为本地演示反馈。服务端返回：${error.message}`);
    messages.push({ role: "assistant", content: latestAssistantText });
    addHistory(chatMode.options[chatMode.selectedIndex].textContent, "本地演示反馈", 85, "API key/额度待确认");
    setStatus("Minimax 暂未连通，已切换为本地演示反馈。请更换有效 API key 后重试。");
    setProviderStatus("Local fallback");
  } finally {
    sendButton.disabled = false;
    if (sendTranscriptButton) sendTranscriptButton.disabled = false;
  }
}

function speakWithBrowser(text) {
  if (!window.speechSynthesis) {
    setStatus("当前浏览器不支持朗读。");
    return;
  }
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = /[a-zA-Z]/.test(text) ? "en-US" : "zh-CN";
  utterance.rate = 0.92;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utterance);
  setStatus("Minimax TTS 暂不可用，正在使用浏览器朗读。");
}

async function speakLatest() {
  const text = latestAssistantText || "请先发送一句口译练习内容，我会给你反馈。";
  setStatus("正在生成语音...");
  speakButton.disabled = true;

  try {
    const response = await fetch("/api/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text })
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.detail || data.error || "语音生成失败");
    }

    const audio = new Audio(data.audioUrl);
    await audio.play();
    setStatus("正在播放 Minimax 语音。");
  } catch {
    speakWithBrowser(text);
  } finally {
    speakButton.disabled = false;
  }
}

function startVoiceInput() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    setStatus("当前浏览器不支持 Web Speech 录音转写，可直接输入文本练习。");
    return;
  }

  if (!recognition) {
    recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.onresult = (event) => {
      const transcript = Array.from(event.results)
        .map((result) => result[0]?.transcript || "")
        .join("");
      chatInput.value = transcript;
    };
    recognition.onend = () => {
      listenButton.disabled = false;
      setStatus("录音转写结束，可发送给 AI 教练。");
    };
    recognition.onerror = () => {
      listenButton.disabled = false;
      setStatus("录音转写失败，可改用文本输入。");
    };
  }

  recognition.lang = chatMode.value === "en-en" ? "en-US" : "zh-CN";
  listenButton.disabled = true;
  setStatus("正在听你说话...");
  recognition.start();
}

function formatTime(value) {
  const minutes = String(Math.floor(value / 60)).padStart(2, "0");
  const secs = String(value % 60).padStart(2, "0");
  return `${minutes}:${secs}`;
}

function toggleRecording() {
  const recording = recordButton.dataset.recording !== "true";
  recordButton.dataset.recording = String(recording);
  recordButton.textContent = recording ? "停止录音" : "开始录音";

  if (recording) {
    recordInterval = window.setInterval(() => {
      seconds += 1;
      recordTimer.textContent = formatTime(seconds);
    }, 1000);
    setStatus("录音计时中。需要转写时点击“录音转写”。");
  } else {
    window.clearInterval(recordInterval);
    setStatus("录音已停止，可以提交或重录。");
  }
}

function setMode(modeKey) {
  const item = modeContent[modeKey] || modeContent["zh-en"];
  document.querySelectorAll("[data-mode-button]").forEach((button) => {
    button.classList.toggle("active", button.dataset.modeButton === modeKey);
  });
  sourceText.textContent = item.source;
  chatInput.value = item.prompt;
  chatMode.value = item.mode;
  setStatus(`已切换到${item.label}。`);
}

function loadQuickTask(task) {
  const tasks = {
    numbers: {
      mode: "zh-en",
      source: "到 2028 年，超过 60% 的高校课程将尝试引入 AI 辅助反馈，但教师仍需负责最终评价。",
      answer: "By 2028, more than 60 percent of university courses will try to introduce AI-assisted feedback, but teachers still need to be responsible for the final evaluation.",
      note: "已生成“数字与限定词专项”：重点保留 2028、60%、but 转折和 final evaluation。"
    },
    paraphrase: {
      mode: "zh-zh",
      source: "口译训练的关键并不是背诵原句，而是在短时间内抓住核心信息并重新组织表达。",
      answer: "口译练习重要的不是照着原句复述，而是快速提取重点，再用清楚自然的话重新说出来。",
      note: "已生成“源语重述专项”：重点练信息压缩、同义替换和逻辑重组。"
    },
    dialogue: {
      mode: "en-zh",
      source: "AI can provide immediate feedback, but students need repeated practice to turn suggestions into stable interpreting habits.",
      answer: "AI 可以提供即时反馈，但学生需要反复练习，才能把建议变成稳定的口译习惯。",
      note: "已生成“AI 对话陪练”材料：重点练转折关系和抽象名词处理。"
    }
  };

  const item = tasks[task];
  if (!item) return;
  sourceText.textContent = item.source;
  chatInput.value = item.answer;
  chatMode.value = item.mode;
  taskBuilderNote.textContent = item.note;
  setStatus(item.note);
  document.querySelector("#practice").scrollIntoView({ behavior: "smooth", block: "start" });
}

function handleUpload(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  uploadStatus.textContent = `已选择：${file.name}。Demo 将其模拟切分为 3 个训练片段，可继续点击专项按钮生成练习。`;
  addHistory("上传材料", file.name, "-", "等待生成训练题");
  setStatus(`已载入 ${file.name}，可选择专项训练路径。`);
}

function exportReport() {
  const report = [
    "反思报告摘要：",
    "1. 本次产品围绕源语重述和中英文转换两个训练点，形成“材料-录音-反馈-重录”的闭环。",
    "2. 当前能力画像显示：信息完整度和语义准确度较好，但术语稳定性和口语流畅度仍需专项练习。",
    "3. 后续优化方向：接入有效 Minimax key 后，使用真实 AI 反馈替代本地演示反馈，并增加更细的语音停顿分析。"
  ].join("\n");
  latestAssistantText = report;
  appendMessage("assistant", report);
  setStatus("已生成反思报告摘要，可用于作业说明。");
  document.querySelector("#coach").scrollIntoView({ behavior: "smooth", block: "start" });
}

sendButton.addEventListener("click", () => sendToCoach(chatInput.value));
if (sendTranscriptButton) sendTranscriptButton.addEventListener("click", () => sendToCoach(chatInput.value));
chatInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
    sendToCoach(chatInput.value);
  }
});

promptButton.addEventListener("click", () => {
  sendToCoach("请根据我当前模式生成一道口译训练题，并说明训练目标。题材可以是教育科技或校园新闻。");
});

speakButton.addEventListener("click", speakLatest);
listenButton.addEventListener("click", startVoiceInput);
recordButton.addEventListener("click", toggleRecording);

document.querySelectorAll("[data-mode-button]").forEach((button) => {
  button.addEventListener("click", () => setMode(button.dataset.modeButton));
});

document.querySelectorAll("[data-quick-task]").forEach((button) => {
  button.addEventListener("click", () => loadQuickTask(button.dataset.quickTask));
});

if (materialUpload) materialUpload.addEventListener("change", handleUpload);
if (exportReportButton) exportReportButton.addEventListener("click", exportReport);
