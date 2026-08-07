const categoryAwards = {
  Cryptography: "Crypto Master",
  Linux: "Linux Ninja",
  OSINT: "OSINT Hunter",
  Web: "Web Wizard",
  "Reverse Engineering": "Reverse Engineer"
};

const computeAchievements = (user, solvedQuestions = []) => {
  const achievements = new Set(user.achievements || []);

  if (solvedQuestions.length >= 1) achievements.add("First Blood");
  if (solvedQuestions.length >= 5) achievements.add("5 Solve Streak");
  if (solvedQuestions.length >= 10) achievements.add("10 Solve Streak");
  if (solvedQuestions.length >= 10 && user.wrongAttempts === 0) achievements.add("Perfect Solver");
  if (solvedQuestions.length >= 3 && user.hintsUsed === 0) achievements.add("Hint Free");

  solvedQuestions.forEach((challenge) => {
    const award = categoryAwards[challenge.category];
    if (award) achievements.add(award);
  });

  return Array.from(achievements);
};

const levelFromScore = (score) => {
  if (score >= 900) return { level: 10, title: "Flag Legend", progress: 100 };
  const level = Math.max(1, Math.floor(score / 100) + 1);
  const progress = Math.min(100, Math.max(0, score % 100));
  return { level, title: `Level ${level} Solver`, progress };
};

module.exports = {
  computeAchievements,
  levelFromScore
};
