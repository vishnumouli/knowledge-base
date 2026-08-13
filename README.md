# Knowledge Base

My personal learning workspace. Each topic lives in its own folder and is taught through self-contained, interactive HTML lessons built with an AI teacher in [Cursor](https://cursor.com), grounded in high-trust sources.

## Topics

### [AI Agents](./ai-agents/)

Understanding, using, and eventually building AI agents in TypeScript. See the [mission](./ai-agents/MISSION.md).

| # | Lesson | Covers |
|---|--------|--------|
| 1 | [What is an AI Agent?](./ai-agents/lessons/0001-what-is-an-ai-agent.html) | The "tools in a loop" definition, task vs workflow vs agent, agent flavors and use cases |
| 2 | [How Tool Calling Actually Works](./ai-agents/lessons/0002-how-tool-calling-works.html) | The order-ticket mechanism, tool anatomy (description/schema/execute), the AI SDK |
| 3 | [What is a Harness?](./ai-agents/lessons/0003-what-is-a-harness.html) | Agent = Model + Harness, harness engineering, why Cursor/Claude Code are harnesses |
| 4 | [Memory, Context & RAG](./ai-agents/lessons/0004-memory-context-and-rag.html) | Context windows, the four memory types, embeddings, vector databases, RAG |
| 5 | [Build a Tiny Agent](./ai-agents/lessons/0005-build-a-tiny-agent.html) | Assemble a running TypeScript agent: `ToolLoopAgent` + two tools + a stop cap |
| 6 | [AGENTS.md and Cursor Rules](./ai-agents/lessons/0006-agents-md-and-cursor-rules.html) | Procedural memory in git: the open AGENTS.md format and Cursor `.mdc` attachment modes |
| 7 | [Agent Skills](./ai-agents/lessons/0007-agent-skills.html) | On-demand procedures, progressive disclosure, SKILL.md vs always-on rules |
| 8 | [MCP — the USB port for tools](./ai-agents/lessons/0008-mcp-usb-for-tools.html) | Host/client/server, tools vs resources vs prompts, plugging servers into Cursor |

Quick references: [Glossary](./ai-agents/reference/glossary.html) · [Memory & RAG cheat sheet](./ai-agents/reference/memory-and-rag.html) · [AGENTS.md &amp; rules cheat sheet](./ai-agents/reference/agents-md-and-rules.html) · [Skills cheat sheet](./ai-agents/reference/agent-skills.html) · [MCP cheat sheet](./ai-agents/reference/mcp.html)

Runnable companion: [`ai-agents/playground/`](./ai-agents/playground/) — optional; needs an OpenAI API key.

## How each topic folder works

- `MISSION.md` — why I'm learning this; every lesson ties back to it
- `lessons/` — numbered, interactive HTML lessons (open them in a browser; each has quizzes with instant feedback)
- `reference/` — compressed, print-friendly cheat sheets and glossaries
- `learning-records/` — what I've actually learned, used to plan the next lesson
- `RESOURCES.md` — curated high-trust sources behind the lessons
- `assets/` — shared stylesheet and interactive widgets reused across lessons

## Viewing lessons

Clone the repo and open any lesson file in a browser — everything is plain HTML/CSS/JS with no build step:

```bash
git clone https://github.com/vishnumouli/knowledge-base.git
open knowledge-base/ai-agents/lessons/0001-what-is-an-ai-agent.html
```
