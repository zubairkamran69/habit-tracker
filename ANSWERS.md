# Habit Tracker — Answers

## 1. How to Run

Open `index.html` in any modern browser. No installation or build tools needed. Data saves to browser's `localStorage` automatically.

## 2. Stack & Design Choices

**Stack**: Vanilla HTML + CSS + JavaScript (no frameworks). Chosen because it's lightweight, requires no build step, and loads instantly.

**Design Decision 1**: Used a **grid layout (7 columns for days)** instead of a list view. A week-at-a-glance grid lets you spot patterns immediately—you can visually see if Tuesday was always missed, vs. scrolling through a list.

**Design Decision 2**: Made checkboxes **square with a 2px border** instead of circles. Squares feel more like digital habit trackers (Google Keep style), and the defined border makes small cells (<30px) easier to click on mobile without accidental neighbors.

## 3. Responsive & Accessibility

**360px phone**: Grid columns shrink to 26px each, day labels hide numbers (just "Mon"), habit name truncates, buttons stack vertically, padding reduced to 0.75rem.

**1440px laptop**: Full spacing (2.5rem padding), comfortable grid with 38px columns, full day labels "Monday 18", horizontal button layout.

**Accessibility—Done**: Keyboard navigation (Tab to focus, Enter/Space to toggle), `aria-checked` updates on each click, `aria-label` describes each checkbox, skip-link-ready semantic HTML.

**Accessibility—Skipped**: We didn't add dark mode. Reason: scope/time, and light blue background has sufficient contrast (WCAG AA for text). Would add it with `:prefers-color-scheme` media query if more time.

## 4. AI Usage

- **Tool**: GitHub Copilot (you, in this session)
- **What I asked**: "Fix checkbox not working on future weeks" → Gave me the `if (!isFuture)` guard code blocking event listeners
- **What I changed**: Removed the guard entirely and let all cells (past, today, future) attach listeners. Original AI suggestion kept future cells disabled; I enabled them because users should be able to plan ahead
- **Also**: Asked for responsive breakpoints → Got single 480px query → I expanded to 720px, 600px, 480px for smoother scaling, and used `minmax(90px, 1fr)` instead of fixed widths for better reflow

## 5. Honest Gap

**Gap**: Streak calculation resets every Sunday regardless of when you started—no "personal week" support (e.g., someone who builds habits Thursday–Wednesday).

**Fix**: Store `startDayOfWeek` per habit, and compute streak windows relative to that. Would take ~30 min to implement the math and test edge cases (leap years, month boundaries).
