const toList = (text) => (text || '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);

// Compares a seeker's skills with a job's required skills
module.exports = (seekerSkills, requiredSkills) => {
  const have = toList(seekerSkills);
  const need = toList(requiredSkills);
  if (need.length === 0) return { percent: null, matched: [], missing: [] };

  const matched = need.filter((s) => have.includes(s));
  const missing = need.filter((s) => !have.includes(s));
  return { percent: Math.round((matched.length / need.length) * 100), matched, missing };
};