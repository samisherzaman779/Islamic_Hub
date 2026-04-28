# PHASE 2 — shadcn/ui Setup (Official Documentation)

Reference: https://ui.shadcn.com/docs/installation/next

---

## Full CLI Steps (Official Method)

### Step 1: Initialize shadcn (for existing Next.js project)

```bash
npx shadcn@latest init
```

**Interactive prompts:**
- Choose: **Next.js** (or Monorepo if applicable)
- Style: **New York**
- Base color: **Neutral**
- CSS variables: **Yes**
- React Server Components: **Yes**
- Components path: **@/components**
- Utils path: **@/lib/utils**
- Import alias: **@/***

**Non-interactive (defaults):**
```bash
npx shadcn@latest init --yes --defaults
```

### Step 2: Add base components

```bash
npx shadcn@latest add button
npx shadcn@latest add card
npx shadcn@latest add tabs
npx shadcn@latest add input
npx shadcn@latest add scroll-area
npx shadcn@latest add dialog
npx shadcn@latest add sheet
npx shadcn@latest add command
```

**Or add all at once:**
```bash
npx shadcn@latest add button card tabs input scroll-area dialog sheet command --yes
```

---

## What the CLI Creates/Modifies

| File | Action |
|------|--------|
| `components.json` | Created — CLI configuration |
| `app/globals.css` | Modified — CSS variables for theming |
| `tailwind.config.ts` | Modified — Colors, radius, darkMode, tailwindcss-animate |
| `lib/utils.ts` | Created — `cn()` helper |
| `components/ui/button.tsx` | Created | 
| `components/ui/card.tsx` | Created |
| `components/ui/tabs.tsx` | Created |
| `components/ui/input.tsx` | Created |
| `components/ui/scroll-area.tsx` | Created |
| `components/ui/dialog.tsx` | Created |
| `components/ui/sheet.tsx` | Created |
| `components/ui/command.tsx` | Created |
| `package.json` | Modified — New dependencies |

---

## Dependencies Added by shadcn

- `class-variance-authority`
- `clsx`
- `tailwind-merge`
- `lucide-react`
- `tailwindcss-animate`
- `@radix-ui/react-slot` (button)
- `@radix-ui/react-tabs`
- `@radix-ui/react-scroll-area`
- `@radix-ui/react-dialog` (dialog + sheet)
- `cmdk` (command)

---

## Example Component Usage

```tsx
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export default function Home() {
  return (
    <div>
      <Button>Click me</Button>
      <Button variant="outline">Outline</Button>
      <Card>
        <CardHeader>
          <CardTitle>Card Title</CardTitle>
        </CardHeader>
        <CardContent>
          <p>Card content goes here.</p>
        </CardContent>
      </Card>
    </div>
  )
}
```

---

## Manual Setup (Applied in this project)

Because the workspace path contains an apostrophe (`Qur'an`), the Cursor terminal cannot run the shadcn CLI. The setup was applied **manually** following the same structure the CLI would produce.

---

## Updated Folder Tree (After Phase 2)

```
Qur'an+Hadees_Platform_+_AI-Bot/
├── app/
│   ├── globals.css          # Updated with CSS variables
│   ├── layout.tsx
│   └── page.tsx             # Example component usage
├── components/
│   └── ui/
│       ├── button.tsx
│       ├── card.tsx
│       ├── command.tsx
│       ├── dialog.tsx
│       ├── input.tsx
│       ├── scroll-area.tsx
│       ├── sheet.tsx
│       └── tabs.tsx
├── docs/
│   └── PHASE2_SHADCN_SETUP.md
├── hooks/
│   └── .gitkeep
├── lib/
│   └── utils.ts             # cn() helper
├── components.json          # shadcn CLI config
├── .gitignore
├── eslint.config.mjs
├── next-env.d.ts
├── next.config.ts
├── package.json             # Updated with shadcn deps
├── postcss.config.mjs
├── README.md
├── tailwind.config.ts       # Updated with theme + tailwindcss-animate
└── tsconfig.json
```
