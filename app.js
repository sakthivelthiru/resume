"use strict";

const resumeFileInput = document.querySelector("#resume-file");
const resumeTextInput = document.querySelector("#resume-text");
const jobDescriptionInput = document.querySelector("#job-description");
const uploadArea = document.querySelector("#upload-area");
let selectedResumeFile = null;

function backendUnavailableMessage() {
  const isLocal = ["localhost", "127.0.0.1"].includes(window.location.hostname);
  return isLocal
    ? "Couldn’t connect to Matchwise. Start the server with “npm start” and open http://127.0.0.1:3000."
    : "Matchwise’s service is unavailable. Redeploy this site with the latest project files.";
}

async function responseJson(response) {
  if (!response.headers.get("content-type")?.toLowerCase().includes("application/json")) {
    throw new Error(backendUnavailableMessage());
  }
  const payload = await response.json();
  if (!response.ok) {
    throw new Error(payload.error || "Something went wrong. Please try again.");
  }
  return payload;
}

const fileInput = resumeFileInput;
const uploadTitle = document.querySelector("#upload-title");
const selectedFileLabel = document.querySelector("#selected-file");
const fileHint = document.querySelector("#file-hint");

document.querySelector("#browse-button").addEventListener("click", () => fileInput.click());
uploadArea.addEventListener("click", (event) => {
  if (event.target.closest("button")) return;
  fileInput.click();
});
uploadArea.addEventListener("keydown", (event) => {
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    fileInput.click();
  }
});

fileInput.addEventListener("change", () => {
  const [file] = fileInput.files;
  if (file) selectResumeFile(file);
});

["dragenter", "dragover"].forEach((eventName) => {
  uploadArea.addEventListener(eventName, (event) => {
    event.preventDefault();
    uploadArea.classList.add("dragging");
  });
});
["dragleave", "drop"].forEach((eventName) => {
  uploadArea.addEventListener(eventName, (event) => {
    event.preventDefault();
    uploadArea.classList.remove("dragging");
  });
});
uploadArea.addEventListener("drop", (event) => {
  const [file] = event.dataTransfer.files;
  if (file) selectResumeFile(file);
});

function showAnalysisError(message) {
  const error = document.querySelector("#analysis-error");
  error.textContent = message;
  error.hidden = false;
}

function hideAnalysisError() {
  const error = document.querySelector("#analysis-error");
  error.textContent = "";
  error.hidden = true;
}

function selectResumeFile(file) {
  const validExtension = /\.(txt|md|text|pdf|docx)$/i.test(file.name);
  if (!validExtension) {
    clearSelectedResume();
    showAnalysisError("Choose a PDF, DOCX, TXT, or Markdown resume.");
    return;
  }
  if (file.size > 5 * 1024 * 1024) {
    clearSelectedResume();
    showAnalysisError("Your resume must be 5 MB or smaller.");
    return;
  }
  selectedResumeFile = file;
  resumeTextInput.value = "";
  updateCount(resumeTextInput, document.querySelector("#resume-count"));
  uploadTitle.textContent = "Resume ready";
  selectedFileLabel.textContent = `${file.name} · ${(file.size / 1024).toFixed(1)} KB`;
  selectedFileLabel.hidden = false;
  fileHint.textContent = "We read the file for this match, then discard it.";
  hideAnalysisError();
}

function clearSelectedResume() {
  selectedResumeFile = null;
  fileInput.value = "";
  selectedFileLabel.hidden = true;
  uploadTitle.textContent = "Drop your resume here";
  fileHint.textContent = "Up to 5 MB · We don’t save your resume";
}

function updateCount(input, output) {
  output.textContent = input.value.length.toLocaleString();
}

resumeTextInput.addEventListener("input", () => {
  updateCount(resumeTextInput, document.querySelector("#resume-count"));
  if (resumeTextInput.value.trim() && selectedResumeFile) {
    clearSelectedResume();
  }
  if (resumeTextInput.value.trim()) hideAnalysisError();
});
jobDescriptionInput.addEventListener("input", () => {
  updateCount(jobDescriptionInput, document.querySelector("#job-count"));
  if (jobDescriptionInput.value.trim()) hideAnalysisError();
});

function renderSkills(container, skills, missing, emptyText) {
  container.replaceChildren();
  if (!skills.length) {
    const empty = document.createElement("span");
    empty.className = "skill-empty";
    empty.textContent = emptyText;
    container.append(empty);
    return;
  }
  skills.forEach((skill) => {
    const chip = document.createElement("span");
    chip.className = missing ? "skill-chip missing" : "skill-chip";
    chip.textContent = skill;
    container.append(chip);
  });
}

function renderResults(result) {
  document.querySelector("#score-value").textContent = `${result.score}%`;
  document.querySelector("#score-title").textContent = result.matchLabel;
  document.querySelector("#score-description").textContent = result.matchSummary;
  document.querySelector("#score-ring").style.setProperty("--score-angle", `${result.score * 3.6}deg`);
  const scoreReaction = result.score >= 85
    ? { emoji: "🚀", text: "Amazing match!", tone: "excellent" }
    : result.score >= 70
      ? { emoji: "😄", text: "Strong match!", tone: "great" }
      : result.score >= 50
        ? { emoji: "🙂", text: "Good potential", tone: "good" }
        : result.score >= 30
          ? { emoji: "🤔", text: "Room to grow", tone: "growing" }
          : { emoji: "🌱", text: "Starting point", tone: "starting" };
  const scoreRing = document.querySelector("#score-ring");
  scoreRing.classList.remove("excellent", "great", "good", "growing", "starting");
  scoreRing.classList.add(scoreReaction.tone);
  scoreRing.classList.remove("animation-pop");
  void scoreRing.offsetWidth;
  scoreRing.classList.add("animation-pop");
  document.querySelector("#score-emoji").textContent = scoreReaction.emoji;
  document.querySelector("#score-reaction").textContent = scoreReaction.text;
  document.querySelector("#matched-count").textContent = result.matchedSkills.length;
  document.querySelector("#missing-count").textContent = result.missingSkills.length;
  renderSkills(
    document.querySelector("#matched-skills"),
    result.matchedSkills,
    false,
    "Add more detail about your skills and projects to find relevant overlaps."
  );
  renderSkills(
    document.querySelector("#missing-skills"),
    result.missingSkills,
    true,
    result.jobSkillCount ? "No skill gaps found in the recognized requirements." : "Try a job post with a few specific skills listed."
  );

  const suggestions = document.querySelector("#suggestions");
  suggestions.replaceChildren();
  result.actionSteps.forEach((step) => {
    const item = document.createElement("li");
    item.textContent = step;
    suggestions.append(item);
  });

  const resources = document.querySelector("#learning-resources");
  resources.replaceChildren();
  if (!result.resources.length) {
    const empty = document.createElement("p");
    empty.className = "skill-empty";
    empty.textContent = "You have a strong skills overlap. Try a portfolio project to show how you use those skills.";
    resources.append(empty);
  } else {
    result.resources.forEach((resource) => {
      const card = document.createElement("article");
      card.className = "resource-card";
      const top = document.createElement("div");
      top.className = "resource-top";
      const skill = document.createElement("span");
      skill.className = "resource-skill";
      skill.textContent = resource.skill;
      const link = document.createElement("a");
      link.className = "resource-link";
      link.href = resource.sourceUrl;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = `Learn: ${resource.sourceName} ↗`;
      top.append(skill, link);
      const project = document.createElement("p");
      project.textContent = `Try this: ${resource.projectIdea}`;
      card.append(top, project);
      resources.append(card);
    });
  }

  document.querySelector("#empty-results").hidden = true;
  document.querySelector("#analysis-results").hidden = false;
}

document.querySelector("#analyze-button").addEventListener("click", async () => {
  hideAnalysisError();
  if (!selectedResumeFile && resumeTextInput.value.trim().length < 30) {
    showAnalysisError("Upload a resume or paste at least 30 characters. Class projects, clubs, and part-time work all count.");
    return;
  }
  if (jobDescriptionInput.value.trim().length < 30) {
    showAnalysisError("Paste a job or internship description with at least 30 characters.");
    return;
  }

  const button = document.querySelector("#analyze-button");
  button.disabled = true;
  button.setAttribute("aria-busy", "true");
  button.querySelector("span:nth-child(2)").textContent = "Finding your match…";

  try {
    let resumeText = resumeTextInput.value.trim();
    if (selectedResumeFile) {
      const extension = selectedResumeFile.name.toLowerCase().match(/\.[^.]+$/)?.[0];
      if ([".txt", ".md", ".text"].includes(extension)) {
        resumeText = (await selectedResumeFile.text()).trim();
      } else if (window.location.hostname.endsWith("github.io")) {
        throw new Error("GitHub Pages can’t run the document-reading backend. Paste your resume text or upload a TXT/MD file instead.");
      }
    }

    if (resumeText) {
      const result = window.MatchwiseAnalyzer.analyzeResume(resumeText, jobDescriptionInput.value);
      renderResults(result);
      return;
    }

    const body = new FormData();
    body.append("jobDescription", jobDescriptionInput.value.trim());
    body.append("resume", selectedResumeFile);
    const response = await fetch("/api/analyze", {
      method: "POST",
      credentials: "same-origin",
      body
    });
    const result = await responseJson(response);
    renderResults(result);
  } catch (error) {
    showAnalysisError(error instanceof TypeError
      ? backendUnavailableMessage()
      : error.message || "We couldn’t analyze that resume. Please try again.");
  } finally {
    button.disabled = false;
    button.removeAttribute("aria-busy");
    button.querySelector("span:nth-child(2)").textContent = "Show me my match";
  }
});
