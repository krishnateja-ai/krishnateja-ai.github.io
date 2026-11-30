# krishnateja-ai.github.io

**Live:** https://krishnateja-ai.github.io

Portfolio of **Krishna Teja K**, an AI/ML engineer in Bengaluru with a focus on cybersecurity.
I build RL environments and verifiers that stress-test LLM agents, then red-team my own graders
until they can't be gamed.

The site works like a small operating system. It boots, grants access, and opens into an
interactive terminal. For a quick read, the CV view has everything on one scrollable page.

## Two ways to view it

| View | What you get |
|---|---|
| **Shell** (`index.html`) | Boot sequence, then a terminal. Type `help`, or tap the command chips. |
| **CV** (`cv.html`) | The same content as a scrollable CV page, with a contact form at the bottom. |

### Terminal commands

| Command | What it does |
|---|---|
| `whoami` | Short intro, streamed word by word |
| `ls` / `cat <name>` | List and open projects and roles, e.g. `cat silentfail-gym` |
| `results` | SilentFail-Gym model evaluation results |
| `scan` | Skills shown as an nmap-style port scan |
| `train` | My journey as a training log (the loss values are decorative) |
| `redteam` | How I attack a verifier before trusting it |
| `ask <question>` | Offline FAQ that matches keywords in your browser; no AI model involved |
| `contact` / `message` | Contact details, or a form that emails me directly |
| `projects`, `experience`, `resume`, `cv`, `sound`, `clear` | What they say |

Tab completes a command and the arrow keys recall history. Add `?skip` to the URL to skip the
boot sequence.

## Featured project: SilentFail-Gym

An RL gym that rewards coding agents only for fixes that keep failures visible.
- 6 Harbor-format tasks.
- A binary verifier: hidden tests plus an AST anti-cheat guard.
- 8 of 8 reward-hacking tricks blocked.
- 48 multi-turn attempts across 4 LLMs, run on free infrastructure.

[Repo](https://github.com/krishnateja-ai/silentfail-gym) ·
[Case studies](https://github.com/krishnateja-ai/silentfail-gym/blob/main/CASE_STUDIES.md)

## How it's built

Plain HTML, CSS and JavaScript. No framework, no build step, no dependencies, and it runs
entirely on free GitHub Pages hosting.

| File | Purpose |
|---|---|
| `content.js` | Single source of truth: profile, projects, experience, skills, results. Both views render from it, so content is edited in one place. |
| `core.js` | Shared engine: neural-network canvas background, boot loader, sound engine, contact form |
| `theme.css` | Shared dark theme for both views |
| `index.html` | Boot sequence and terminal |
| `cv.html` | CV view |
| `resume.pdf`, `silentfail-gym-cover.png` | Assets |

Details:
- **Sound** is generated live with the Web Audio API, so the site ships no audio files. It
  starts only after your first click and can be muted from the status bar.
- **Contact form** messages reach me as a formatted email through
  [FormSubmit](https://formsubmit.co), with a spam honeypot and a fallback to your email app.
- **Accessibility:** keyboard navigation, screen-reader announcements for terminal output,
  `prefers-reduced-motion` support, and print styles on the CV page.

## Run locally

```bash
git clone https://github.com/krishnateja-ai/krishnateja-ai.github.io
cd krishnateja-ai.github.io
python3 -m http.server 8000
# open http://localhost:8000
```

To change any text on the site, edit `content.js`.

## Roadmap

- A retrieval-based "ask" assistant grounded only in my own content, with citations
- A custom domain

## Contact

- Email: krishnateja.aiml@gmail.com
- Phone: +91 95852 55561
- [LinkedIn](https://www.linkedin.com/in/krishna-teja-k-ai)
- [GitHub](https://github.com/krishnateja-ai)

© 2026 Krishna Teja K. All rights reserved.
