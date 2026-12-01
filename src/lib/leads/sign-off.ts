// Ends a draft with the reviewer's first name ("— Ana"), so the reply reads as written by a
// person. Added in the review box (where they can still edit or delete it), never by the AI.

export function firstName(fullName: string): string {
  return fullName.trim().split(/\s+/)[0] ?? "";
}

export function withSignOff(draft: string, name: string): string {
  const text = draft.trimEnd();
  const first = firstName(name);
  if (!text || !first) return draft; // nothing to sign, or no name to sign with
  if (text.endsWith(first)) return text; // already signed (e.g. the AI or a person added it)
  return `${text}\n\n— ${first}`;
}
