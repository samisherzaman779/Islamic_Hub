export interface NamazItemData {
  arabic: string;
  urdu: string;
  english: string;
  transliteration?: string;
}

export interface NamazDisplayItem {
  phase: string;
  arabic: string;
  urdu: string;
  english: string;
  transliteration?: string;
  isTakbirMove?: boolean;
  repeat?: number;
}

export interface NamazPhaseDef {
  phase: string;
  items?: string[];
  count?: number;
  jalsaItem?: string;
  repeat?: number;
}

export interface NamazRakatDef {
  rakatNumber: number;
  phases: NamazPhaseDef[];
  tashahhud?: "short" | "full";
}

export interface NamazShared {
  [key: string]: NamazItemData;
}

export function resolveRakatItems(
  rakat: NamazRakatDef,
  shared: NamazShared,
  tashahhudShort?: NamazItemData,
  tashahhudFull?: NamazItemData[]
): NamazDisplayItem[] {
  const result: NamazDisplayItem[] = [];

  for (const p of rakat.phases) {
    if (p.phase === "takbir_move") {
      const takbir = shared.takbir;
      if (takbir) {
        result.push({
          phase: "takbir_move",
          ...takbir,
          isTakbirMove: true,
        });
      }
      continue;
    }

    if (p.phase === "sajdah" && p.count) {
      const tasbih = p.items?.[0] ? shared[p.items[0]] : null;
      const jalsa = p.jalsaItem ? shared[p.jalsaItem] : null;
      if (tasbih) {
        for (let i = 0; i < p.count; i++) {
          result.push({ phase: "sajdah", ...tasbih, repeat: p.repeat });
          if (i < p.count - 1 && jalsa) {
            result.push({ phase: "jalsa", ...jalsa });
          }
        }
      }
      continue;
    }

    if (p.items) {
      for (const key of p.items) {
        const item = shared[key];
        if (item) {
          result.push({ phase: p.phase, ...item, repeat: p.repeat });
        }
      }
    }
  }

  if (rakat.tashahhud === "short" && tashahhudShort) {
    result.push({ phase: "tashahhud", ...tashahhudShort });
  }

  if (rakat.tashahhud === "full" && tashahhudFull) {
    for (const item of tashahhudFull) {
      result.push({ phase: "tashahhud", ...item });
    }
  }

  return result;
}

export function getTashahhudFullItems(shared: NamazShared): NamazItemData[] {
  return [
    shared.tashahhud_full_1,
    shared.tashahhud_shahadah,
    shared.salawat,
    shared.final_dua,
  ].filter(Boolean) as NamazItemData[];
}
