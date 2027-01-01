export function hasReyMention(text: string) {
  return /@rey\b/i.test(text);
}

export function stripReyMention(text: string) {
  return text.replace(/@rey\b/gi, "").trim();
}

export function isReyAuthor(author: string) {
  return /^rey$/i.test(author.trim());
}

/** Legacy: message starts with @rey (still supported). */
export function isReySummonStart(text: string) {
  return /^@rey\b/i.test(text.trim());
}

function replyCallName(author: string): string {
  return author.replace(/^@+/, "").replace(/^you\s*·\s*/i, "").trim();
}

export function buildReyQuestion(
  text: string,
  replyTo?: { author: string; preview: string } | null,
): string {
  const stripped = stripReyMention(text);
  if (stripped && replyTo && !isReyAuthor(replyTo.author)) {
    const who = replyCallName(replyTo.author);
    return `${stripped}\n\n(Thread: ${who} said "${replyTo.preview}". Address ${who} and others by call name only; weigh both sides if members disagree.)`;
  }
  if (stripped) return stripped;
  if (replyTo && !isReyAuthor(replyTo.author)) {
    const who = replyCallName(replyTo.author);
    return `Regarding ${who}'s message ("${replyTo.preview}"): share your view. Call them ${who} — no @ prefix.`;
  }
  if (replyTo && isReyAuthor(replyTo.author)) {
    return text.trim() || "Continue — the floor is yours.";
  }
  return "You were summoned — what shall we examine?";
}

export type ReyInvokeTrigger = "mention" | "reply_to_rey" | "mention_in_thread";

export function detectReyInvoke(
  text: string,
  replyTo?: { author: string; preview: string } | null,
): { invoke: boolean; trigger: ReyInvokeTrigger; question: string } | null {
  const mention = hasReyMention(text);
  const replyToRey = replyTo && isReyAuthor(replyTo.author);

  if (mention) {
    const trigger: ReyInvokeTrigger =
      replyTo && !isReyAuthor(replyTo.author) ? "mention_in_thread" : "mention";
    return { invoke: true, trigger, question: buildReyQuestion(text, replyTo) };
  }
  if (replyToRey && text.trim()) {
    return {
      invoke: true,
      trigger: "reply_to_rey",
      question: buildReyQuestion(text, replyTo),
    };
  }
  return null;
}