import { affiliationText, getEasyCharacters, isUsableText } from "./data.js";

const STAT_LABELS = {
  intelligence: "intelligence",
  strength: "strength",
  speed: "speed",
  durability: "durability",
  power: "power",
  combat: "combat",
};

const GROUP_QUERIES = [
  { label: "Justice League", needles: ["justice league"] },
  { label: "Teen Titans", needles: ["teen titans"] },
  { label: "Green Lantern Corps", needles: ["green lantern corps"] },
  { label: "Birds of Prey", needles: ["birds of prey"] },
  { label: "Suicide Squad", needles: ["suicide squad"] },
  { label: "Justice Society of America", needles: ["justice society"] },
];

function shuffle(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function pick(list) {
  return list[Math.floor(Math.random() * list.length)];
}

function uniqueBy(list, keyFn) {
  const seen = new Set();
  return list.filter((item) => {
    const key = keyFn(item);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function possessive(name) {
  return /s$/i.test(name) ? `${name}'` : `${name}'s`;
}

function articleFor(word) {
  return /^[aeiou]/i.test(word) ? "an" : "a";
}

function countMap(characters, keyFn) {
  const map = new Map();
  characters.forEach((character) => {
    const key = keyFn(character);
    if (!key) return;
    map.set(key, (map.get(key) || 0) + 1);
  });
  return map;
}

function buildIndexes(characters) {
  const fullNameCounts = countMap(characters, (c) => c.fullName.toLowerCase());
  const birthCounts = countMap(characters, (c) => c.placeOfBirth.toLowerCase());
  const appearanceCounts = countMap(characters, (c) => c.firstAppearance.toLowerCase());
  const heightCounts = countMap(characters, (c) => c.height?.metric || "");
  const weightCounts = countMap(characters, (c) => c.weight?.metric || "");
  const aliasOwners = new Map();
  const identityOwners = new Map();

  characters.forEach((character) => {
    const identities = [character.displayName, character.name, character.fullName, ...character.aliases]
      .filter(isUsableText)
      .map((value) => value.toLowerCase());
    identities.forEach((identity) => {
      if (!identityOwners.has(identity)) identityOwners.set(identity, new Set());
      identityOwners.get(identity).add(character.id);
    });
    character.aliases.forEach((alias) => {
      const key = alias.toLowerCase();
      if (!aliasOwners.has(key)) aliasOwners.set(key, new Set());
      aliasOwners.get(key).add(character.id);
    });
  });

  return {
    fullNameCounts,
    birthCounts,
    appearanceCounts,
    heightCounts,
    weightCounts,
    aliasOwners,
    identityOwners,
  };
}

function poolForDifficulty(characters, difficulty) {
  if (difficulty === "easy") {
    const easy = getEasyCharacters(characters);
    return easy.length >= 8 ? easy : characters;
  }
  if (difficulty === "medium") {
    return characters.filter((character) => {
      return character.fullName || character.aliases.length || character.placeOfBirth || character.groupAffiliation;
    });
  }
  return characters;
}

function typesForDifficulty(difficulty) {
  if (difficulty === "easy") {
    return ["realName", "realName", "identifyByRealName", "identity", "alias", "villain", "hero"];
  }
  if (difficulty === "medium") {
    return [
      "realName",
      "identifyByRealName",
      "alias",
      "birthplace",
      "identifyByBirthplace",
      "affiliation",
      "race",
      "villain",
      "hero",
      "identity",
    ];
  }
  return [
    "realName",
    "alias",
    "birthplace",
    "firstAppearance",
    "affiliation",
    "race",
    "highestStat",
    "height",
    "weight",
    "villain",
    "identity",
  ];
}

function unusedCharacters(pool, usedCharacterIds) {
  const unused = pool.filter((character) => !usedCharacterIds.has(character.id));
  return unused.length >= 4 ? unused : pool;
}

function pickDistractors(pool, correct, count, predicate = () => true) {
  const options = shuffle(pool.filter((character) => character.id !== correct.id && predicate(character)));
  return uniqueBy(options, (character) => character.displayName.toLowerCase()).slice(0, count);
}

function makeQuestion({ key, type, prompt, answers, character, explanation, fact }) {
  const cleaned = answers.map((answer) => ({
    text: String(answer.text).trim(),
    correct: Boolean(answer.correct),
  }));
  const shuffled = shuffle(cleaned);
  const correctIndex = shuffled.findIndex((answer) => answer.correct);
  return {
    key,
    type,
    prompt,
    answers: shuffled,
    correctIndex,
    characterId: character.id,
    character,
    explanation,
    fact,
  };
}

function factFor(character) {
  if (character.firstAppearance) {
    return `${character.displayName} first appeared in ${character.firstAppearance}.`;
  }
  if (character.fullName && character.fullName.toLowerCase() !== character.displayName.toLowerCase()) {
    return `${possessive(character.displayName)} real name is ${character.fullName}.`;
  }
  if (character.placeOfBirth) {
    return `${character.displayName} was born in ${character.placeOfBirth}.`;
  }
  if (character.groupAffiliation) {
    return `${character.displayName} is associated with ${character.groupAffiliation.split(";")[0].trim()}.`;
  }
  return `In this game's character database, ${character.displayName} has a combat rating of ${character.powerstats.combat}.`;
}

function validateQuestion(question) {
  if (!question || !isUsableText(question.prompt) || !Array.isArray(question.answers)) return false;
  if (question.answers.length !== 4) return false;
  const texts = question.answers.map((answer) => answer.text.toLowerCase());
  if (texts.some((text) => !isUsableText(text))) return false;
  if (new Set(texts).size !== 4) return false;
  const correct = question.answers.filter((answer) => answer.correct);
  if (correct.length !== 1) return false;
  if (question.correctIndex < 0 || question.correctIndex > 3) return false;
  if (!question.answers[question.correctIndex].correct) return false;
  return true;
}

function realNameQuestion(pool, indexes, usedCharacterIds) {
  const candidates = unusedCharacters(pool, usedCharacterIds).filter((character) => {
    return (
      character.fullName &&
      character.fullName.toLowerCase() !== character.displayName.toLowerCase() &&
      character.fullName.toLowerCase() !== character.name.toLowerCase() &&
      indexes.fullNameCounts.get(character.fullName.toLowerCase()) === 1
    );
  });
  if (!candidates.length) return null;
  const character = pick(candidates);
  const distractors = pickDistractors(
    pool,
    character,
    3,
    (other) =>
      other.fullName &&
      other.fullName.toLowerCase() !== character.fullName.toLowerCase() &&
      indexes.fullNameCounts.get(other.fullName.toLowerCase()) === 1
  );
  if (distractors.length < 3) return null;
  return makeQuestion({
    key: `realName:${character.id}`,
    type: "realName",
    prompt: `What is ${possessive(character.displayName)} real name?`,
    answers: [
      { text: character.fullName, correct: true },
      ...distractors.map((other) => ({ text: other.fullName, correct: false })),
    ],
    character,
    explanation: `${possessive(character.displayName)} real name is ${character.fullName}.`,
    fact: factFor(character),
  });
}

function identifyByRealNameQuestion(pool, indexes, usedCharacterIds) {
  const base = realNameQuestion(pool, indexes, usedCharacterIds);
  if (!base) return null;
  const character = base.character;
  const distractors = pickDistractors(pool, character, 3);
  if (distractors.length < 3) return null;
  return makeQuestion({
    key: `identifyByRealName:${character.id}`,
    type: "identifyByRealName",
    prompt: `Which character's real name is ${character.fullName}?`,
    answers: [
      { text: character.displayName, correct: true },
      ...distractors.map((other) => ({ text: other.displayName, correct: false })),
    ],
    character,
    explanation: `${character.displayName} is the character whose real name is ${character.fullName}.`,
    fact: factFor(character),
  });
}

function isRecognizableAlias(alias) {
  return /^(the |captain |doctor |mr\. |ms\. )/i.test(alias)
    || alias.split(" ").length >= 3
    || /(knight|steel|crime|archer|speedster|mortal|cheese|thunder|princess|goddess)/i.test(alias);
}

function uniqueAliases(character, indexes, difficulty) {
  return character.aliases.filter((alias) => {
    const key = alias.toLowerCase();
    const owners = indexes.aliasOwners.get(key);
    const identities = indexes.identityOwners.get(key);
    if (!owners || owners.size !== 1) return false;
    if (identities && identities.size !== 1) return false;
    if (key === character.displayName.toLowerCase() || key === character.name.toLowerCase()) return false;
    if (alias.length < 3) return false;
    if (difficulty === "easy" && !isRecognizableAlias(alias)) return false;
    return true;
  });
}

function aliasQuestion(pool, indexes, usedCharacterIds, difficulty) {
  const candidates = unusedCharacters(pool, usedCharacterIds).filter((character) => uniqueAliases(character, indexes, difficulty).length);
  if (!candidates.length) return null;
  const character = pick(candidates);
  const alias = pick(uniqueAliases(character, indexes, difficulty));
  const distractors = pickDistractors(pool, character, 3, (other) => {
    return !other.aliases.some((item) => item.toLowerCase() === alias.toLowerCase())
      && other.fullName.toLowerCase() !== alias.toLowerCase()
      && other.displayName.toLowerCase() !== alias.toLowerCase();
  });
  if (distractors.length < 3) return null;
  return makeQuestion({
    key: `alias:${character.id}:${alias.toLowerCase()}`,
    type: "alias",
    prompt: `Which character is also known as ${alias}?`,
    answers: [
      { text: character.displayName, correct: true },
      ...distractors.map((other) => ({ text: other.displayName, correct: false })),
    ],
    character,
    explanation: `${character.displayName} is also known as ${alias}.`,
    fact: factFor(character),
  });
}

function identityQuestion(pool, indexes, usedCharacterIds) {
  const candidates = unusedCharacters(pool, usedCharacterIds).filter((character) => {
    return (
      character.fullName &&
      character.fullName.toLowerCase() !== character.displayName.toLowerCase() &&
      indexes.identityOwners.get(character.fullName.toLowerCase())?.size === 1
    );
  });
  if (!candidates.length) return null;
  const character = pick(candidates);
  const distractors = pickDistractors(pool, character, 3);
  if (distractors.length < 3) return null;
  return makeQuestion({
    key: `identity:${character.id}`,
    type: "identity",
    prompt: `Which character is also known as ${character.fullName}?`,
    answers: [
      { text: character.displayName, correct: true },
      ...distractors.map((other) => ({ text: other.displayName, correct: false })),
    ],
    character,
    explanation: `${character.fullName} is ${character.displayName}.`,
    fact: factFor(character),
  });
}

function birthplaceQuestion(pool, indexes, usedCharacterIds) {
  const candidates = unusedCharacters(pool, usedCharacterIds).filter((character) => {
    return character.placeOfBirth && indexes.birthCounts.get(character.placeOfBirth.toLowerCase()) === 1;
  });
  if (!candidates.length) return null;
  const character = pick(candidates);
  const distractors = uniqueBy(
    shuffle(pool.filter((other) => other.placeOfBirth && other.placeOfBirth.toLowerCase() !== character.placeOfBirth.toLowerCase())),
    (other) => other.placeOfBirth.toLowerCase()
  ).slice(0, 3);
  if (distractors.length < 3) return null;
  return makeQuestion({
    key: `birthplace:${character.id}`,
    type: "birthplace",
    prompt: `Where was ${character.displayName} born?`,
    answers: [
      { text: character.placeOfBirth, correct: true },
      ...distractors.map((other) => ({ text: other.placeOfBirth, correct: false })),
    ],
    character,
    explanation: `${character.displayName} was born in ${character.placeOfBirth}.`,
    fact: factFor(character),
  });
}

function identifyByBirthplaceQuestion(pool, indexes, usedCharacterIds) {
  const base = birthplaceQuestion(pool, indexes, usedCharacterIds);
  if (!base) return null;
  const character = base.character;
  const distractors = pickDistractors(
    pool,
    character,
    3,
    (other) => other.placeOfBirth.toLowerCase() !== character.placeOfBirth.toLowerCase()
  );
  if (distractors.length < 3) return null;
  return makeQuestion({
    key: `identifyByBirthplace:${character.id}`,
    type: "identifyByBirthplace",
    prompt: `Which character was born in ${character.placeOfBirth}?`,
    answers: [
      { text: character.displayName, correct: true },
      ...distractors.map((other) => ({ text: other.displayName, correct: false })),
    ],
    character,
    explanation: `${character.displayName} was born in ${character.placeOfBirth}.`,
    fact: factFor(character),
  });
}

function firstAppearanceQuestion(pool, indexes, usedCharacterIds) {
  const candidates = unusedCharacters(pool, usedCharacterIds).filter((character) => {
    return character.firstAppearance && indexes.appearanceCounts.get(character.firstAppearance.toLowerCase()) === 1;
  });
  if (!candidates.length) return null;
  const character = pick(candidates);
  const distractors = pickDistractors(
    pool,
    character,
    3,
    (other) => other.firstAppearance.toLowerCase() !== character.firstAppearance.toLowerCase()
  );
  if (distractors.length < 3) return null;
  return makeQuestion({
    key: `firstAppearance:${character.id}`,
    type: "firstAppearance",
    prompt: `Which character first appeared in ${character.firstAppearance}?`,
    answers: [
      { text: character.displayName, correct: true },
      ...distractors.map((other) => ({ text: other.displayName, correct: false })),
    ],
    character,
    explanation: `${character.displayName} first appeared in ${character.firstAppearance}.`,
    fact: factFor(character),
  });
}

function alignmentQuestion(pool, usedCharacterIds, alignment, prompt) {
  const matches = unusedCharacters(pool, usedCharacterIds).filter((character) => character.alignment === alignment);
  const others = pool.filter((character) => character.alignment && character.alignment !== alignment && character.alignment !== "neutral");
  if (!matches.length || others.length < 3) return null;
  const character = pick(matches);
  const distractors = pickDistractors(others, character, 3);
  if (distractors.length < 3) return null;
  return makeQuestion({
    key: `${alignment}:${character.id}`,
    type: alignment === "bad" ? "villain" : "hero",
    prompt,
    answers: [
      { text: character.displayName, correct: true },
      ...distractors.map((other) => ({ text: other.displayName, correct: false })),
    ],
    character,
    explanation: `${character.displayName} is classified as a ${character.alignmentLabel.toLowerCase()} in this character database.`,
    fact: factFor(character),
  });
}

function raceQuestion(pool, usedCharacterIds) {
  const raceCounts = countMap(pool, (character) => character.race.toLowerCase());
  const candidates = unusedCharacters(pool, usedCharacterIds).filter((character) => {
    return character.race && character.race.toLowerCase() !== "human" && (raceCounts.get(character.race.toLowerCase()) || 0) >= 1;
  });
  if (!candidates.length) return null;
  const character = pick(candidates);
  const distractors = pickDistractors(
    pool,
    character,
    3,
    (other) => other.race && other.race.toLowerCase() !== character.race.toLowerCase()
  );
  if (distractors.length < 3) return null;
  return makeQuestion({
    key: `race:${character.id}`,
    type: "race",
    prompt: `Which character is ${articleFor(character.race)} ${character.race}?`,
    answers: [
      { text: character.displayName, correct: true },
      ...distractors.map((other) => ({ text: other.displayName, correct: false })),
    ],
    character,
    explanation: `${character.displayName} is listed as ${character.race} in this character database.`,
    fact: factFor(character),
  });
}

function currentAffiliation(character) {
  return affiliationText(character).split("formerly")[0];
}

function affiliationQuestion(pool, usedCharacterIds) {
  const groups = shuffle(GROUP_QUERIES);
  for (const group of groups) {
    const matches = pool.filter((character) => group.needles.some((needle) => currentAffiliation(character).includes(needle)));
    const nonMatches = pool.filter((character) => character.groupAffiliation && !group.needles.some((needle) => currentAffiliation(character).includes(needle)));
    const unusedMatches = unusedCharacters(matches, usedCharacterIds);
    if (unusedMatches.length && nonMatches.length >= 3) {
      const character = pick(unusedMatches);
      const distractors = pickDistractors(nonMatches, character, 3);
      if (distractors.length < 3) continue;
      return makeQuestion({
        key: `affiliation:${group.label}:${character.id}`,
        type: "affiliation",
        prompt: `Which character is a member of the ${group.label}?`,
        answers: [
          { text: character.displayName, correct: true },
          ...distractors.map((other) => ({ text: other.displayName, correct: false })),
        ],
        character,
        explanation: `${character.displayName} is listed as a member of the ${group.label} in this character database.`,
        fact: factFor(character),
      });
    }
  }
  return null;
}

function highestStatQuestion(pool, usedCharacterIds) {
  const stats = shuffle(Object.keys(STAT_LABELS));
  for (const stat of stats) {
    for (let attempt = 0; attempt < 24; attempt += 1) {
      const sample = shuffle(pool).slice(0, 4);
      if (sample.length < 4) return null;
      const ranked = [...sample].sort((a, b) => b.powerstats[stat] - a.powerstats[stat]);
      if (ranked[0].powerstats[stat] === ranked[1].powerstats[stat]) continue;
      if (usedCharacterIds.has(ranked[0].id) && usedCharacterIds.size < pool.length - 1) continue;
      const character = ranked[0];
      return makeQuestion({
        key: `highestStat:${stat}:${sample.map((item) => item.id).sort((a, b) => a - b).join("-")}`,
        type: "highestStat",
        prompt: `According to this game's character database ratings, which character has the highest ${STAT_LABELS[stat]} rating?`,
        answers: sample.map((item) => ({
          text: item.displayName,
          correct: item.id === character.id,
        })),
        character,
        explanation: `${character.displayName} has the highest ${STAT_LABELS[stat]} rating among these choices, with a database rating of ${character.powerstats[stat]}.`,
        fact: `In this game's character database, ${character.displayName} has ${STAT_LABELS[stat]} ${character.powerstats[stat]}.`,
      });
    }
  }
  return null;
}

function measureQuestion(pool, indexes, usedCharacterIds, kind) {
  const counts = kind === "height" ? indexes.heightCounts : indexes.weightCounts;
  const candidates = unusedCharacters(pool, usedCharacterIds).filter((character) => {
    const measure = character[kind];
    return measure && counts.get(measure.metric) === 1;
  });
  if (!candidates.length) return null;
  const character = pick(candidates);
  const distractors = uniqueBy(
    shuffle(pool.filter((other) => other[kind] && other[kind].metric !== character[kind].metric)),
    (other) => other[kind].metric
  ).slice(0, 3);
  if (distractors.length < 3) return null;
  const label = kind === "height" ? "height" : "weight";
  return makeQuestion({
    key: `${kind}:${character.id}`,
    type: kind,
    prompt: `According to this game's character database, what is ${possessive(character.displayName)} listed ${label}?`,
    answers: [
      { text: character[kind].label, correct: true },
      ...distractors.map((other) => ({ text: other[kind].label, correct: false })),
    ],
    character,
    explanation: `${character.displayName} is listed at ${character[kind].label} in this character database.`,
    fact: factFor(character),
  });
}

function generateOne(pool, allCharacters, indexes, difficulty, usedKeys, usedCharacterIds) {
  const types = shuffle(typesForDifficulty(difficulty));
  for (const type of types) {
    let question = null;
    if (type === "realName") question = realNameQuestion(pool, indexes, usedCharacterIds);
    if (type === "identifyByRealName") question = identifyByRealNameQuestion(pool, indexes, usedCharacterIds);
    if (type === "alias") question = aliasQuestion(pool, indexes, usedCharacterIds, difficulty);
    if (type === "identity") question = identityQuestion(pool, indexes, usedCharacterIds);
    if (type === "birthplace") question = birthplaceQuestion(pool, indexes, usedCharacterIds);
    if (type === "identifyByBirthplace") question = identifyByBirthplaceQuestion(pool, indexes, usedCharacterIds);
    if (type === "firstAppearance") question = firstAppearanceQuestion(pool, indexes, usedCharacterIds);
    if (type === "villain") question = alignmentQuestion(pool, usedCharacterIds, "bad", "Which of these characters is a villain?");
    if (type === "hero") question = alignmentQuestion(pool, usedCharacterIds, "good", "Which of these characters is a hero?");
    if (type === "race") question = raceQuestion(pool, usedCharacterIds);
    if (type === "affiliation") question = affiliationQuestion(pool, usedCharacterIds);
    if (type === "highestStat") question = highestStatQuestion(pool, usedCharacterIds);
    if (type === "height") question = measureQuestion(pool, indexes, usedCharacterIds, "height");
    if (type === "weight") question = measureQuestion(pool, indexes, usedCharacterIds, "weight");

    if (question && validateQuestion(question) && !usedKeys.has(question.key)) {
      return question;
    }
  }

  // Last-resort fallback uses the full roster so a round can still be completed.
  const fallback = realNameQuestion(allCharacters, indexes, usedCharacterIds)
    || aliasQuestion(allCharacters, indexes, usedCharacterIds, difficulty)
    || alignmentQuestion(allCharacters, usedCharacterIds, "bad", "Which of these characters is a villain?");
  if (fallback && validateQuestion(fallback) && !usedKeys.has(fallback.key)) return fallback;
  return null;
}

export function generateQuiz(characters, { difficulty, count }) {
  const pool = poolForDifficulty(characters, difficulty);
  const indexes = buildIndexes(characters);
  const usedKeys = new Set();
  const usedCharacterIds = new Set();
  const questions = [];
  let attempts = 0;

  while (questions.length < count && attempts < count * 60) {
    attempts += 1;
    const question = generateOne(pool, characters, indexes, difficulty, usedKeys, usedCharacterIds);
    if (!question) continue;
    usedKeys.add(question.key);
    usedCharacterIds.add(question.characterId);
    questions.push(question);
  }

  if (questions.length < count) {
    throw new Error("Could not generate a complete set of valid trivia questions.");
  }

  return questions;
}

export { validateQuestion };
