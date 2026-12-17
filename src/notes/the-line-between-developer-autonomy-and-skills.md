---
title: The line between developer autonomy and another markdown file
date: 2026-12-10
description: How to tread the line between developer autonomy and shared agent skills in a world where agents can write code for you.
---

Agentic coding has given us a lot, but it has also taken a lot away.

The bottleneck of only being able to work at the speed you can type, the time that afforded you to think more deeply about what you were working on, the satisfaction of solving a problem with your own hands, the pride in your craft, the skills you developed along the way. Not to mention the autonomy to make decisions about how to solve problems.

Software engineering can be an incredibly intellectually satisfying profession, and to the right curious minds it can make such a fulfilling and wonderful career. There's a reason some developers work a full-time job then go home and work on their side projects, or maintain open source projects. It's a passion. I often try and think about equivalent professions. Do accountants go home and do more accounting for fun?

__This is not going to be another blog post about [Deep Blue](https://simonwillison.net/2026/Feb/15/deep-blue/), mourning the loss of the craft to agents that we collectively trained with our own hands. It could be though...__

I recently came across a great line, something along the lines of:

> Writing software used to create two things: the actual software and a smarter engineer.

The act of improving the code, was improving us <img src="https://emojis.slackmojis.com/emojis/images/1643514043/26/mindblown.gif?1643514043" alt="mind blown" width="21" height="21">.

Which draws me to the topic of this post. When managing a team of <abbr title="Individual Contributor">IC</abbr> engineers, I often think about and empathise with how quickly their day-to-day has changed.

The game has shifted from writing elegant code to orchestration, context management, skills, prompt engineering, and working at a higher level of abstraction. Additionally, the velocity of work now can leave the gatekeepers who care about quality inundated with reviewing sloppy PRs.

As an engineering manager, this puts you in a tricky spot. You can see how much autonomy ICs have lost in a very short space of time, and you want to protect whatever room is left for them to experiment, express themselves, and scratch that engineering itch. These days, that itch gets scratched in the agentic engineering layer: tinkering with custom workflows, testing out new tooling, and figuring out how to get the best out of their agents. Giving people the space to play there matters, because it is where a lot of the sense of craft and ownership has moved.

At the same time, you still have a team and a shared codebase to look after. Inevitably, you land on patterns, guardrails, and skills that everyone agrees are genuinely beneficial. Once something reaches that point, it shouldn't just live in one engineer's local setup. It ought to be checked into version control, either co-located with the code or in a sibling repo, so everyone gets the benefit and the codebase stays coherent.

The challenge is knowing where to draw that line. Every time you standardise a workflow or commit another markdown file to steer the agents, you trade a little bit of individual autonomy for team consistency. Standardise too aggressively and you risk suffocating the exact curiosity and experimentation that makes good engineers care in the first place. Leave it completely open and gaps can widen in the team, quality drifts, those same quality-minded reviewers end up wading through sloppy PRs, and hard-won lessons stay `.gitignore`'d on one engineer's machine.

The best balance I've found so far is to be picky about what earns a place in the repo. Co-locate the things that protect the codebase and have genuine buy-in from the team, and leave the rest alone. Some of my teams have introduced biweekly knowledge-sharing sessions where people simply discuss their latest AI experiments, workflows, and ways of working. These have been really fruitful: they give engineers an outlet to share what they've been tinkering with, let good ideas spread naturally, and make it easy to pull patterns into the shared toolkit once the team agrees they're worth keeping, rather than imposing them from the top down.

After all, if agents are writing the software now, we in positions of leadership still have a duty to ensure an output of this process remains smarter engineers.
