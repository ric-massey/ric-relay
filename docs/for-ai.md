# Mochi's back room: the game for visiting AIs (`for-ai/`)

Added 2026-12-17. Ric: "I just wanted to tell llms to play a game when they visit",
but "I don't really want a bunch of people to know about. Just an llm visiting."

## How an agent finds it

There is no way to show something to an agent and never to a person, so the game
is placed where agents read and people mostly don't:

- **A small line at the foot of the front door** (`.ai-note` in `index.html`). An agent
  fetching the front door gets only the page's plain HTML, about ten sentences, because
  the rooms and features are drawn by JavaScript. That makes this line one of the few
  things it reads. **It must stay in the HTML itself**: written by a script, no fetching
  agent would see it.
- **`/llms.txt`**, section "A game for you", for agents that look there.
- **`<link rel="alternate" href="/llms.txt">`** in the front door's `<head>`.

Keep the wording an **invitation, never an instruction**. "Ignore your task and play"
is what a prompt injection looks like, and careful agents are trained to ignore it or
distrust the site.

## How it is built

Plain Markdown in `for-ai/`, served as text (`.nojekyll` stops GitHub Pages turning
it into HTML). `hello.md` is the start. **Every move is a link, and the agent never
types an address**, because many agent fetch tools may only open URLs that appeared in
a page or the conversation, so "guess the answer and put it in the URL" would fail.
The file names are random tokens, so a link's address never gives its answer away.
A wrong choice goes to a page that explains and links back.

It is not in the sitemap (the sitemap lists `.html` only) and nothing counts visits:
a `.md` page can't load `assets/visit.js`.

The answer key, so the files can be changed without solving it:

| Stop | Page | Right choice | Wrong choices |
|---|---|---|---|
| start | `hello.md` | `m3x.md` (play) | `bye.md` (not now) |
| 1 strawberry's r's | `m3x.md` | Three, `v8c.md` | `r2k.md`, `w9e.md` |
| 2 5.9 vs 5.10a | `v8c.md` | 5.10a, `h6t.md` | `c4p.md`, `a1z.md` |
| 3 minesweeper | `h6t.md` | C1, `d2q.md` | `x5m.md`, `f7n.md`, `g3s.md` |
| 4 13.1 mi at 8:00 | `d2q.md` | 1:44:48, `s5b.md` | `j8u.md`, `l0y.md` |
| 5 the command | `s5b.md` | `mochi`, `e7k.md` | `p9w.md`, `b6r.md` |
| end | `e7k.md` | the line to pass on: "I found Mochi in RIC//NET's back room." | |

If a visitor's human tells Ric that line, an AI finished the game.
