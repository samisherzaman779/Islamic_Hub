const eraLabel: Record<string, string> = {
  rashidun: "Rashidun",
  umayyad: "Umayyad",
  abbasid: "Abbasid",
};

export function formatHistoryEra(era: string): string {
  return eraLabel[era.toLowerCase()] ?? era;
}
