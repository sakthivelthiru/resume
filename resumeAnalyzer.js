"use strict";

const skillGroups = [
  { name: "JavaScript", terms: ["javascript", "ecmascript"] },
  { name: "TypeScript", terms: ["typescript"] },
  { name: "Python", terms: ["python"] },
  { name: "Java", terms: ["java"] },
  { name: "C++", terms: ["c++"] },
  { name: "C#", terms: ["c#"] },
  { name: "Go", terms: ["golang", "go language"] },
  { name: "Rust", terms: ["rust"] },
  { name: "HTML", terms: ["html"] },
  { name: "CSS", terms: ["css"] },
  { name: "React", terms: ["react", "react.js"] },
  { name: "Angular", terms: ["angular"] },
  { name: "Vue", terms: ["vue", "vue.js"] },
  { name: "Node.js", terms: ["node.js", "nodejs"] },
  { name: "SQL", terms: ["sql", "postgresql", "mysql", "sqlite"] },
  { name: "MongoDB", terms: ["mongodb"] },
  { name: "Git", terms: ["git", "github"] },
  { name: "REST APIs", terms: ["rest api", "rest apis", "restful api", "restful apis"] },
  { name: "GraphQL", terms: ["graphql"] },
  { name: "Docker", terms: ["docker"] },
  { name: "Kubernetes", terms: ["kubernetes"] },
  { name: "AWS", terms: ["aws", "amazon web services"] },
  { name: "Azure", terms: ["azure"] },
  { name: "Google Cloud", terms: ["gcp", "google cloud platform"] },
  { name: "CI/CD", terms: ["ci/cd", "continuous integration", "continuous delivery"] },
  { name: "Machine learning", terms: ["machine learning", "ml"] },
  { name: "Generative AI", terms: ["generative ai", "large language model", "llm"] },
  { name: "Data analysis", terms: ["data analysis", "data analytics"] },
  { name: "Data visualization", terms: ["data visualization", "data visualisation"] },
  { name: "Data science", terms: ["data science"] },
  { name: "Excel", terms: ["excel", "microsoft excel"] },
  { name: "Power BI", terms: ["power bi", "powerbi"] },
  { name: "Tableau", terms: ["tableau"] },
  { name: "Pandas", terms: ["pandas"] },
  { name: "Statistics", terms: ["statistics", "statistical analysis"] },
  { name: "Agile", terms: ["agile"] },
  { name: "Scrum", terms: ["scrum"] },
  { name: "Project management", terms: ["project management"] },
  { name: "Jira", terms: ["jira"] },
  { name: "Product management", terms: ["product management"] },
  { name: "User research", terms: ["user research"] },
  { name: "UX design", terms: ["ux design", "user experience", "usability testing"] },
  { name: "UI design", terms: ["ui design", "user interface"] },
  { name: "Figma", terms: ["figma"] },
  { name: "Prototyping", terms: ["prototyping", "prototype design"] },
  { name: "Accessibility", terms: ["accessibility", "wcag"] },
  { name: "SEO", terms: ["seo", "search engine optimization", "search engine optimisation"] },
  { name: "Digital marketing", terms: ["digital marketing", "content marketing"] },
  { name: "Communication", terms: ["communication", "written communication"] },
  { name: "Leadership", terms: ["leadership"] },
  { name: "Teamwork", terms: ["teamwork", "collaboration"] },
  { name: "Problem-solving", terms: ["problem solving", "problem-solving"] },
  { name: "Critical thinking", terms: ["critical thinking"] },
  { name: "Time management", terms: ["time management"] },
  { name: "Customer service", terms: ["customer service", "customer support"] },
  { name: "Stakeholder management", terms: ["stakeholder management"] },
  { name: "Presentation skills", terms: ["presentation skills", "public speaking"] },
  { name: "Financial analysis", terms: ["financial analysis", "financial modeling"] },
  { name: "Budgeting", terms: ["budgeting", "budget management"] }
];

const learningResources = {
  "JavaScript": ["MDN JavaScript guide", "https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Scripting"],
  "TypeScript": ["TypeScript handbook", "https://www.typescriptlang.org/docs/handbook/intro.html"],
  "Python": ["Python tutorial", "https://docs.python.org/3/tutorial/"],
  "Java": ["Dev.java learning", "https://dev.java/learn/"],
  "C++": ["Learn C++", "https://www.learncpp.com/"],
  "C#": ["Microsoft Learn: C#", "https://learn.microsoft.com/en-us/training/paths/get-started-c-sharp-part-1/"],
  "Go": ["A Tour of Go", "https://go.dev/tour/"],
  "Rust": ["The Rust Book", "https://doc.rust-lang.org/book/"],
  "HTML": ["MDN HTML guide", "https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Structuring_content"],
  "CSS": ["MDN CSS guide", "https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Styling_basics"],
  "React": ["React: Learn", "https://react.dev/learn"],
  "Angular": ["Angular tutorials", "https://angular.dev/tutorials"],
  "Vue": ["Vue guide", "https://vuejs.org/guide/introduction.html"],
  "Node.js": ["Node.js learn", "https://nodejs.org/en/learn"],
  "SQL": ["SQLBolt interactive lessons", "https://sqlbolt.com/"],
  "MongoDB": ["MongoDB University", "https://learn.mongodb.com/"],
  "Git": ["Atlassian Git tutorials", "https://www.atlassian.com/git/tutorials"],
  "REST APIs": ["MDN: HTTP and APIs", "https://developer.mozilla.org/en-US/docs/Web/HTTP"],
  "GraphQL": ["How to GraphQL", "https://www.howtographql.com/"],
  "Docker": ["Docker getting started", "https://docs.docker.com/get-started/"],
  "Kubernetes": ["Kubernetes interactive tutorials", "https://kubernetes.io/docs/tutorials/"],
  "AWS": ["AWS Skill Builder", "https://skillbuilder.aws/"],
  "Azure": ["Microsoft Learn: Azure", "https://learn.microsoft.com/en-us/training/azure/"],
  "Google Cloud": ["Google Cloud training", "https://cloud.google.com/learn/training"],
  "CI/CD": ["GitHub Actions learning path", "https://docs.github.com/en/actions/learn-github-actions"],
  "Machine learning": ["Kaggle Learn", "https://www.kaggle.com/learn"],
  "Generative AI": ["Google Cloud: Generative AI learning path", "https://www.cloudskillsboost.google/paths/118"],
  "Data analysis": ["Kaggle Learn: Data Analytics", "https://www.kaggle.com/learn"],
  "Data visualization": ["Microsoft Learn: Power BI", "https://learn.microsoft.com/en-us/training/powerplatform/power-bi/"],
  "Data science": ["Kaggle Learn", "https://www.kaggle.com/learn"],
  "Excel": ["Microsoft Learn: Excel", "https://support.microsoft.com/en-us/excel"],
  "Power BI": ["Microsoft Learn: Power BI", "https://learn.microsoft.com/en-us/training/powerplatform/power-bi/"],
  "Tableau": ["Tableau free training", "https://www.tableau.com/learn/training"],
  "Pandas": ["Pandas getting started", "https://pandas.pydata.org/docs/getting_started/intro_tutorials/"],
  "Statistics": ["Khan Academy: Statistics", "https://www.khanacademy.org/math/statistics-probability"],
  "Agile": ["Atlassian Agile Coach", "https://www.atlassian.com/agile"],
  "Scrum": ["Scrum Guide", "https://scrumguides.org/scrum-guide.html"],
  "Project management": ["Atlassian project management", "https://www.atlassian.com/project-management"],
  "Jira": ["Atlassian University", "https://university.atlassian.com/student/catalog"],
  "Product management": ["Atlassian product management", "https://www.atlassian.com/agile/product-management"],
  "User research": ["Nielsen Norman Group: UX research", "https://www.nngroup.com/articles/which-ux-research-methods/"],
  "UX design": ["Figma UX design resources", "https://www.figma.com/resource-library/"],
  "UI design": ["Figma design resources", "https://www.figma.com/resource-library/"],
  "Figma": ["Figma learning resources", "https://help.figma.com/hc/en-us/categories/360002051613-Learn-design"],
  "Prototyping": ["Figma prototyping guide", "https://help.figma.com/hc/en-us/articles/360040314193-Create-interactive-components-with-variants"],
  "Accessibility": ["W3C accessibility fundamentals", "https://www.w3.org/WAI/fundamentals/"],
  "SEO": ["Google Search Central", "https://developers.google.com/search/docs/fundamentals/seo-starter-guide"],
  "Digital marketing": ["HubSpot Academy", "https://academy.hubspot.com/"],
  "Communication": ["Toastmasters speaking resources", "https://www.toastmasters.org/resources/public-speaking-tips"],
  "Leadership": ["Atlassian Team Playbook", "https://www.atlassian.com/team-playbook"],
  "Teamwork": ["Atlassian Team Playbook", "https://www.atlassian.com/team-playbook"],
  "Problem-solving": ["OpenLearn: Problem solving", "https://www.open.edu/openlearn/education-development/learning-to-learn-become-a-better-learner/content-section-4.2"],
  "Critical thinking": ["OpenLearn: Critical thinking", "https://www.open.edu/openlearn/education-development/critical-thinking-skills/content-section-0"],
  "Time management": ["UC Berkeley: Time management", "https://slc.berkeley.edu/time-management"],
  "Customer service": ["HubSpot Academy", "https://academy.hubspot.com/"],
  "Stakeholder management": ["Atlassian project management", "https://www.atlassian.com/project-management"],
  "Presentation skills": ["Toastmasters speaking resources", "https://www.toastmasters.org/resources/public-speaking-tips"],
  "Financial analysis": ["Khan Academy: Finance", "https://www.khanacademy.org/economics-finance-domain/core-finance"],
  "Budgeting": ["Khan Academy: Finance", "https://www.khanacademy.org/economics-finance-domain/core-finance"]
};

const projectIdeas = {
  "JavaScript": "Build an interactive study planner with deadlines and a progress bar.",
  "TypeScript": "Add typed forms and reusable components to a small student club website.",
  "Python": "Create a study-hours tracker that reads a CSV and charts weekly progress.",
  "Java": "Build a course-registration console app using classes and collections.",
  "C++": "Make a command-line quiz game and track scores in a file.",
  "C#": "Create a simple campus event check-in app.",
  "Go": "Build a small JSON API for sharing study-group sessions.",
  "Rust": "Create a command-line flashcard app with saved decks.",
  "HTML": "Make an accessible portfolio page for a class project.",
  "CSS": "Recreate a campus event page with responsive layouts and clear typography.",
  "React": "Build a campus-club directory with search and event cards.",
  "SQL": "Design a database for a student budget or library-book tracker.",
  "Git": "Publish a class project with a clean commit history and README.",
  "Data analysis": "Analyze a public student-life dataset and share three findings.",
  "Machine learning": "Train a small model on a public dataset and explain its limits.",
  "UX design": "Interview three classmates and redesign one frustrating campus task.",
  "UI design": "Create a mobile-first timetable screen and test it with a classmate.",
  "Figma": "Prototype a student event-finder app and ask a friend to test the flow.",
  "Communication": "Present a project in three minutes and ask peers for specific feedback.",
  "Project management": "Plan a study-group event with milestones, owners, and a Kanban board."
};

const stopWords = new Set([
  "about", "across", "after", "also", "and", "are", "because", "been", "being", "both", "build",
  "candidate", "candidates", "could", "day", "deliver", "demonstrated", "develop", "different",
  "each", "environment", "experience", "for", "from", "good", "have", "help", "including", "into",
  "join", "knowledge", "looking", "more", "must", "need", "needed", "our", "over", "position",
  "preferred", "provide", "related", "role", "should", "skill", "skills", "strong", "such", "team",
  "that", "their", "this", "through", "time", "using", "want", "well", "what", "when", "where",
  "which", "while", "will", "with", "work", "working", "years", "you", "your"
]);

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function containsTerm(text, term) {
  const expression = new RegExp(`(^|[^a-z0-9])${escapeRegExp(term)}(?=$|[^a-z0-9])`, "i");
  return expression.test(text);
}

function findSkills(text) {
  const normalized = text.toLowerCase().normalize("NFKC").replace(/[–—]/g, "-");
  return skillGroups
    .filter((group) => group.terms.some((term) => containsTerm(normalized, term)))
    .map((group) => group.name);
}

function extractKeywords(text) {
  const excluded = new Set(skillGroups.flatMap((group) => group.terms.flatMap((term) => term.split(/[^a-z0-9+#]+/))));
  const counts = new Map();
  const words = text.toLowerCase().match(/[a-z][a-z+#.-]{2,}/g) || [];
  for (const word of words) {
    const clean = word.replace(/^[.-]+|[.-]+$/g, "");
    if (clean.length < 4 || stopWords.has(clean) || excluded.has(clean)) continue;
    counts.set(clean, (counts.get(clean) || 0) + 1);
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 10)
    .map(([word]) => word);
}

function analyzeResume(resumeText, jobDescription) {
  const resume = resumeText.trim();
  const description = jobDescription.trim();
  if (resume.length < 30 || description.length < 30) {
    throw new Error("Resume and job description must each contain at least 30 characters.");
  }

  const jobSkills = findSkills(description);
  const resumeSkills = new Set(findSkills(resume));
  const matchedSkills = jobSkills.filter((skill) => resumeSkills.has(skill));
  const missingSkills = jobSkills.filter((skill) => !resumeSkills.has(skill));
  const keywords = extractKeywords(description);
  const resumeWords = new Set((resume.toLowerCase().match(/[a-z][a-z+#.-]{2,}/g) || [])
    .map((word) => word.replace(/^[.-]+|[.-]+$/g, "")));
  const matchedKeywords = keywords.filter((keyword) => resumeWords.has(keyword));
  const skillCoverage = jobSkills.length ? matchedSkills.length / jobSkills.length : null;
  const keywordCoverage = keywords.length ? matchedKeywords.length / keywords.length : null;

  let score = 0;
  if (skillCoverage !== null && keywordCoverage !== null) {
    score = Math.round(skillCoverage * 80 + keywordCoverage * 20);
  } else if (skillCoverage !== null) {
    score = Math.round(skillCoverage * 100);
  } else if (keywordCoverage !== null) {
    score = Math.round(keywordCoverage * 100);
  }

  const resources = missingSkills.slice(0, 4).map((skill) => {
    const [sourceName, sourceUrl] = learningResources[skill] || [
      "freeCodeCamp learning library",
      "https://www.freecodecamp.org/learn/"
    ];
    return {
      skill,
      sourceName,
      sourceUrl,
      projectIdea: projectIdeas[skill] || `Build a small portfolio project that demonstrates ${skill.toLowerCase()} in a real student or community scenario.`
    };
  });

  const actionSteps = [];
  if (missingSkills.length) {
    actionSteps.push(`Choose one skill to work on first—${missingSkills.slice(0, 2).join(" and ")} are good starting points.`);
  }
  if (matchedSkills.length) {
    actionSteps.push(`Move your strongest overlap, such as ${matchedSkills.slice(0, 2).join(" and ")}, near the top of your resume.`);
  }
  if (!/\b\d+%|\b\d+\+?\s*(users|students|projects|hours|people|customers|weeks|months)\b/i.test(resume)) {
    actionSteps.push("Add a real result or project detail where you can—classwork, clubs, volunteering, and personal projects count.");
  }
  if (!actionSteps.length) {
    actionSteps.push("Tailor your summary to this role and keep your strongest relevant project easy to find.");
  }

  const [matchLabel, matchSummary] = score >= 80
    ? ["Strong overlap", "Your resume includes many of the skills and terms in this role."]
    : score >= 55
      ? ["Good starting point", "You already have relevant experience. A few focused updates could make it clearer."]
      : score >= 30
        ? ["Room to grow", "Some experience lines up. Use the skill ideas below to plan your next steps."]
        : ["Fresh opportunity", "This role asks for several areas not yet visible in your resume. Start with one manageable skill."];

  return {
    score,
    matchLabel,
    matchSummary,
    matchedSkills,
    missingSkills,
    matchedKeywords,
    jobSkillCount: jobSkills.length,
    resources,
    actionSteps
  };
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { analyzeResume, findSkills };
}
if (typeof window !== "undefined") {
  window.MatchwiseAnalyzer = { analyzeResume, findSkills };
}
