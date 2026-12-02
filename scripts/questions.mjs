// Questions for players to think about while building (Description tab). All optional. The GM picks which sets show
// (setting "questionSets") and can add their own (setting "questionnaire", separated by |). Answers are kept by the
// question's text, so turning a set on or off never shuffles them, and answered questions go into the biography.

import { MODULE_ID } from "./util.mjs";

export const QUESTION_SETS = {
  general: { label: "General (any campaign)", questions: [
    "Where did you grow up, and what was it like?",
    "Who raised you, and are they still alive?",
    "What do you want most, and what happens if you never get it?",
    "What is one thing you would never do, whatever it cost?",
    "Who do you owe a debt, and who owes you one?",
    "What mistake do you still regret?",
    "Why do you adventure instead of living a quieter life?",
    "Who is the most important person in your life right now?",
    "What do you carry that matters far more than its price?",
    "What do you do when you're afraid?",
    "What makes you laugh?",
    "How do you know one of the other characters, or why do you trust them?",
    "What secret do you know that the others don't?"
  ] },
  wow: { label: "World of Warcraft", questions: [
    "Which faction do you call home: do you believe in it, or do you just belong to it?",
    "Where were you during the last war, and what did it cost you?",
    "What do you really think of the other faction? Have you ever known one of them as a person?",
    "Which city, village or camp is home, and who is waiting for you there?",
    "Which power do you trust (the Light, the Earth Mother, the elements, the loa, the arcane), and which one frightens you?",
    "Which hero or leader of Azeroth do you admire, and whom do you blame for the world's troubles?",
    "What have you heard about the blight, and has it touched anyone you know?",
    "What would make you defy your Warchief or your king?",
    "Which race or people outside your own do you get along with best, and why?",
    "What old wound, enemy or curse from Azeroth's history still follows your family?"
  ] }
};

const setting = key => { try { return game.settings.get(MODULE_ID, key); } catch { return null; } };

/** The questions to show, in order: the chosen sets, then the GM's own. [{ key, text, set }] */
export function builderQuestions() {
  const chosen = [...(setting("questionSets") ?? [])];
  const out = [];
  for ( const id of Object.keys(QUESTION_SETS) ) if ( chosen.includes(id) ) for ( const q of QUESTION_SETS[id].questions ) out.push({ key: q, text: q, set: QUESTION_SETS[id].label });
  String(setting("questionnaire") ?? "").split("|").map(q => q.trim()).filter(Boolean).forEach((q, i) => out.push({ key: q, text: q, set: "From your GM", legacy: String(i) }));
  return out;
}

/** An answer, read by question text (or, for the GM's own questions, by the position older builds used). */
export function answerFor(answers, q) {
  return answers?.[q.key] ?? (q.legacy !== undefined ? answers?.[q.legacy] : undefined) ?? "";
}
