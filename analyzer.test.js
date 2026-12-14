"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const { analyzeResume, findSkills } = require("./resumeAnalyzer");

test("skill aliases are counted once and case-insensitively", () => {
  assert.deepEqual(findSkills("React, React.js, Python, and SQL"), ["Python", "React", "SQL"]);
});

test("a complete skills and keyword match returns 100 percent", () => {
  const resume = "Seeking a student with Python, SQL, project work, and clear analysis.";
  const job = "Seeking a student with Python, SQL, project work, and clear analysis.";
  const result = analyzeResume(resume, job);

  assert.equal(result.score, 100);
  assert.deepEqual(result.missingSkills, []);
});

test("missing skills include a learning resource and a portfolio project idea", () => {
  const result = analyzeResume(
    "Student developer with Python and SQL coursework and class projects.",
    "Intern role needing Python, SQL, React, and Figma skills for student projects."
  );
  const react = result.resources.find((resource) => resource.skill === "React");

  assert.ok(result.score < 100);
  assert.ok(result.missingSkills.includes("React"));
  assert.equal(react.sourceUrl, "https://react.dev/learn");
  assert.match(react.projectIdea, /campus-club/i);
});

test("analysis rejects incomplete resume or job text", () => {
  assert.throws(() => analyzeResume("Too short", "A sufficiently long job description to be useful."), /at least 30 characters/);
});
