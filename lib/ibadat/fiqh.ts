export type FiqhSchool = "hanafi" | "jafari";

export const NAMAZ_FIQH_STORAGE_KEY = "namaz-fiqh";

export function normalizeFiqhParam(value: string | null | undefined): FiqhSchool {
  return value === "jafari" ? "jafari" : "hanafi";
}
