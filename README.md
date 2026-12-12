# FBT BPAT: Buss–Perry Aggression Test with action plan

FBT BPAT, from Future Business & Technology: a single-page web app based on the Buss–Perry Aggression Questionnaire (1992).

## Files
- `index.html`: all views (home, details form, questionnaire, report, tools, result-code lookup)
- `content.js`: questions, average scores, a problem and solution for every item, strategies, support numbers. **Edit wording here.**
- `app.js`: scoring, rendering, charts, tools and the PDF report
- `scene3d.js`: 3D graphics (three.js r128): the home-page sculpture and the rotating 3D score pillars
- `games.js`: four skill games, badges and game recommendations
- `style.css`: the visual design, including 3D cards, buttons and flips

## Features
- Optional name, comparison group and age group for the report
- Animated questionnaire with a progress ring, keyboard shortcuts (1–5, ←, →) and a back button
- Report tabs:
  - **Overview:** radar chart and score bars compared with the Buss & Perry (1992) averages
  - **Problems & solutions:** every item scored 4–5 becomes a problem card showing what it means, the solution and one thing to try today, with filters and a risk alert
  - **Action plan:** focus area, strategies by area, a 7-day checklist and a 30-day goal
  - **Progress:** a chart and table of results over time
  - **Get help:** guidance on when to seek help, and Saudi support numbers
- Tools: box breathing, an anger thermometer, and an anger log with thought reframing
- 3D: an animated glossy sculpture on the home page, rotating 3D score pillars with rings marking the average, tilting cards, 3D buttons and flip cards
- Accuracy: the original Buss & Perry response anchors, a response check (straight-lining, contradictory answers, answering too fast), a full table of answers with reverse scoring shown, and a "How your scores are calculated" panel
- Games, recommended from your report: Cool Head (anger, go/no-go impulse control), Benefit of the Doubt (hostility, fair interpretations), Say It Better (verbal, assertive replies) and Exit Plan (physical, safe choices under time pressure), with badges and best scores
- PDF report built with jsPDF, including the response check, games played and an appendix of all 29 answers, plus a copyable text summary
- Everything is stored in the browser (localStorage). There is no server.

Not a diagnosis. For education and self-reflection only.
