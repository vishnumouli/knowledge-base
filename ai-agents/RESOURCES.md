# AI Agents Resources

## Knowledge

- [Article: "Building Effective AI Agents" — Anthropic Engineering](https://www.anthropic.com/engineering/building-effective-agents)
  The canonical essay on the workflow-vs-agent distinction and when to use each. Use for: definitions, architecture patterns, "should this be an agent?" decisions.
- [Article: "Agents" (definition post) — Simon Willison](https://simonwillison.net/2025/Sep/18/agents/)
  Pins down the consensus definition: "An LLM agent runs tools in a loop to achieve a goal." Use for: cutting through terminology confusion.
- [Guide: "Agentic Engineering Patterns" — Simon Willison](https://simonwillison.net/guides/agentic-engineering-patterns/what-is-agentic-engineering/)
  Practical guide to working with coding agents, including "How coding agents work" (harness, tools, system prompts). Use for: understanding Cursor/Claude Code internals.
- [Talk: "How We Build Effective Agents" — Barry Zhang, Anthropic (AI Engineer Summit)](https://www.youtube.com/watch?v=D7_ipDqhtwk)
  Task vs workflow vs agent taxonomy, plus a checklist for when an agent is worth building. Use for: the "when to build an agent" decision.
- [Article: "Effective context engineering for AI agents" — Anthropic Engineering](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents)
  What goes into an agent's context window and why it matters. Use for: later lessons on context windows and memory.
- [Docs: Vercel AI SDK](https://ai-sdk.dev/docs)
  The main TypeScript toolkit for calling LLMs and building agents in Next.js. Use for: the "build your first agent in TypeScript" phase of the mission.
- [Article: "Agent Harness Engineering" — Addy Osmani](https://addyosmani.com/blog/agent-harness-engineering/)
  The clearest tour of what's inside a harness (Agent = Model + Harness) and why it dominates results. Use for: harness concepts, the components list. (Also published on [O'Reilly Radar](https://www.oreilly.com/radar/agent-harness-engineering/).)
- [Article: "The Anatomy of an Agent Harness" — LangChain](https://www.langchain.com/blog/the-anatomy-of-an-agent-harness)
  Component-by-component breakdown from a team that builds harnesses. Use for: deeper harness architecture when the building phase starts.
- [Book chapter: "How Coding Agent Harnesses Work" — Effective Coding Agents](https://www.sankara.net/ai/effective-coding-agents/book/html/ch-02-how-coding-agent-harnesses-work.html)
  Free online book chapter; the "10% model, 90% harness" framing and the dispatch→govern→pause→persist control sequence. Use for: understanding Cursor/Claude Code internals in depth.
- [Article: "Harness Engineering: Making AI Coding Agents Work" — Faros AI](https://www.faros.ai/blog/harness-engineering)
  The prompt → context → harness engineering timeline and Mitchell Hashimoto's founding habit. Use for: the discipline's history and the five harness layers.
- [Docs: "Memory" concepts — LangChain](https://docs.langchain.com/oss/python/concepts/memory)
  The clearest practical write-up of the semantic/episodic/procedural taxonomy with agent examples. Use for: memory system design questions. (Python docs, but the concepts are language-agnostic.)
- [Paper: "Cognitive Architectures for Language Agents" (CoALA) — Sumers, Yao, Narasimhan, Griffiths](https://arxiv.org/abs/2309.02427)
  The academic origin of the agent memory taxonomy. Use for: going deep on memory architecture; skim only.
- [Docs: AI SDK Embeddings — Vercel](https://ai-sdk.dev/docs/ai-sdk-core/embeddings)
  `embed`, `embedMany`, `cosineSimilarity` — the TypeScript primitives for RAG and semantic memory. Use for: the building phase.
- [Docs: Building Agents — Vercel AI SDK](https://ai-sdk.dev/docs/agents/building-agents)
  Official `ToolLoopAgent` API: instructions, tools, `stopWhen` / `isStepCount`, `generate()`. Use for: writing TypeScript agents. Overview: [Agents: Overview](https://ai-sdk.dev/docs/agents/overview).
- [Spec: AGENTS.md](https://agents.md/)
  Open "README for agents" format. Use for: what to put in a root AGENTS.md, nested files, precedence vs chat prompts.
- [Docs: Cursor Rules](https://cursor.com/docs/rules)
  `.cursor/rules/*.mdc` frontmatter: `alwaysApply`, `globs`, `description`. Use for: when a rule actually loads.
- [Docs: Cursor Agent Skills](https://cursor.com/docs/skills)
  SKILL.md frontmatter, directories, progressive loading, `/migrate-to-skills`. Use for: writing project or user skills.
- [Spec: Agent Skills](https://agentskills.io)
  Open standard for portable skill folders. Use for: the format that works across Cursor, Claude Code, Codex, Copilot.
- [Docs: MCP server concepts](https://modelcontextprotocol.io/docs/learn/server-concepts)
  Tools vs resources vs prompts; host/client/server. Use for: what MCP actually is.
- [Docs: Cursor MCP](https://cursor.com/docs/mcp)
  `mcp.json`, stdio vs URL, marketplace install. Use for: plugging a server into Cursor.

## Wisdom (Communities)

- [r/AI_Agents](https://reddit.com/r/AI_Agents)
  Active subreddit focused specifically on building agents. Use for: seeing what real builders struggle with, asking build questions.
- [Vercel AI SDK GitHub Discussions](https://github.com/vercel/ai/discussions)
  Where TypeScript agent builders ask implementation questions. Use for: concrete AI SDK problems once building starts.

## Gaps

- A high-trust, beginner-friendly, TypeScript-first "build an agent from scratch" tutorial (most are Python). Search again when the mission reaches the building phase.
