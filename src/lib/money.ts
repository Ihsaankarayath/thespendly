/** All application money is a safe integer number of paise. Rupees exist only at I/O boundaries. */
export function sanitizeMoneyInput(value: string): string {
  let whole = "";
  let fraction = "";
  let point = false;
  for (const character of value) {
    if (character === ".") { point = true; continue; }
    if (!/[0-9]/.test(character)) continue;
    if (!point && whole.length < 7) whole += character;
    if (point && fraction.length < 2) fraction += character;
  }
  return whole + (point ? `.${fraction}` : "");
}

export function parseMoneyInput(value: string): number | null {
  if (!/^(?:\d{1,7}(?:\.\d{0,2})?|\.\d{1,2})$/.test(value)) return null;
  const [whole = "", fraction = ""] = value.split(".");
  return Number(BigInt(whole || "0") * 100n + BigInt(fraction.padEnd(2, "0")));
}

/** Read exact database numerics / legacy rupee values; round aggregate averages to the nearest paisa. */
export function rupeesToPaise(value: unknown): number {
  let text = String(value ?? "0");
  if (/e/i.test(text)) {
    const [mantissa = "0", exponent = "0"] = text.toLowerCase().split("e");
    const sign = mantissa.startsWith("-") ? "-" : "";
    const unsigned = mantissa.replace(/^[+-]/, "");
    const [whole = "0", fraction = ""] = unsigned.split(".");
    const digits = whole + fraction;
    const point = whole.length + Number(exponent);
    text = sign + (point <= 0 ? `0.${"0".repeat(-point)}${digits}` : point >= digits.length ? digits + "0".repeat(point - digits.length) : `${digits.slice(0, point)}.${digits.slice(point)}`);
  }
  const match = /^(-?)(\d+)(?:\.(\d*))?$/.exec(text);
  if (!match) return 0;
  const fraction = match[3] ?? "";
  const absolute = BigInt(match[2] ?? "0") * 100n + BigInt(fraction.slice(0, 2).padEnd(2, "0")) + (Number(fraction[2] ?? "0") >= 5 ? 1n : 0n);
  const paise = Number(match[1] ? -absolute : absolute);
  if (!Number.isSafeInteger(paise)) throw new Error("Amount exceeds exact money range");
  return paise;
}

export function moneyDecimal(paise: number): string {
  if (!Number.isSafeInteger(paise)) throw new Error("Money must be whole paise");
  const value = BigInt(paise);
  const absolute = value < 0n ? -value : value;
  return `${value < 0n ? "-" : ""}${absolute / 100n}.${String(absolute % 100n).padStart(2, "0")}`;
}

export function moneyInput(paise: number): string {
  return paise === 0 ? "" : moneyDecimal(paise).replace(/\.00$/, "");
}

export function formatMoney(paise: number, prefix = "₹"): string {
  const [whole = "0", fraction = "00"] = moneyDecimal(paise).split(".");
  return `${prefix}${paise < 0 ? "-" : ""}${BigInt(whole.replace("-", "")).toLocaleString("en-IN")}${fraction === "00" ? "" : `.${fraction}`}`;
}

/** Generated Data API types use number; send a decimal STRING on the wire, never a floating-point rupee. */
export function databaseMoney(paise: number): number {
  return moneyDecimal(paise) as unknown as number;
}

export function moneyPercent(amount: number, total: number): number {
  if (total <= 0) return 0;
  const numerator = BigInt(amount) * 100n;
  const denominator = BigInt(total);
  return Number((numerator + denominator / 2n) / denominator);
}

export function moneyAtLeastPercent(amount: number, total: number, percent: number): boolean {
  return total > 0 && BigInt(amount) * 100n >= BigInt(total) * BigInt(percent);
}

export function monthlyMoneyCeiling(paise: number, months: number): number {
  return Number((BigInt(paise) + BigInt(months) - 1n) / BigInt(months));
}