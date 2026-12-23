const DAY = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", year: "numeric" });
const TIME = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" });

/** when one was left, by the visitor's own clock */
export const whenOf = (at: string) => `${DAY.format(new Date(at))}, ${TIME.format(new Date(at))}`;
export const dayOf = (at: Date) => DAY.format(at);
