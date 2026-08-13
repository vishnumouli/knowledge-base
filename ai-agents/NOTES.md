# Notes

## Teaching preferences
- Treat as a beginner in coding and full-stack development. No assumed AI/ML background.
- Comes from the TypeScript world (React, Next.js, some Hono/tRPC/Express). Use TS code and web-dev analogies wherever possible.
- Explicitly asked for analogies: "explain in analogies so that I understand better."
- Wants complete code with explanations when code is shown, not fragments.

## Session log (brief)
- 2026-08-06: Workspace created. Lesson 0001 (What is an AI Agent?) covers the core definition, task/workflow/agent taxonomy, terminal vs coding agents, real examples, and use cases. Next candidates: how tool/function calling actually works (with TS), or anatomy of a coding agent like Cursor.
- 2026-08-06 (later): User reports understanding lesson 1 (record 0002). Lesson 0002 (How Tool Calling Actually Works) built: restaurant/order-ticket analogy, three parts of a tool, real AI SDK v7 code (`tool()`, `inputSchema`, `isStepCount`), interactive loop stepper (new shared asset `loop-stepper.js`), warm-up retrieval quiz from lesson 1. Next candidates: build a tiny working agent in TS end-to-end, or system prompts & context windows.
- 2026-08-07: User reports understanding lesson 2 (record 0003) and asked for a harness lesson unprompted.
- 2026-08-07 (later): User requested a dedicated, deliberately bigger lesson on memory/context/RAG before building. Lesson 0004 (Memory, Context & RAG) built as a "double lesson" with a ToC: amnesia problem → context window (desk analogy) → write/read design → CoALA taxonomy (working/semantic/episodic/procedural) → embeddings (GPS-for-meaning) → vector DBs (pgvector default for his stack) → RAG (open-book exam, two steppers reused) → decision table + FAQ. New reference: memory-and-rag.html cheat sheet. Glossary gained 9 memory/RAG entries. NEXT LESSON AGREED: build a tiny TS agent end-to-end. Lesson 0003 (What is a Harness?) built: engine/car analogy, Agent = Model + Harness, harness components mapped to things he's seen in Cursor, Cursor/Claude Code ARE harnesses, harness engineering (Hashimoto habit, prompt→context→harness phases), LangChain 52.8%→66.5% Terminal-Bench evidence, "your repo is part of the harness" practical section. Glossary gained harness-engineering and rules-file entries. Next candidates: build a tiny TS agent end-to-end (strong candidate — he knows all the parts now), or context windows & system prompts.
- 2026-08-13: Lesson 0005 (Build a Tiny Agent). ToolLoopAgent + weather + writeNote, hash-map dispatch, isStepCount(6). Playground at ai-agents/playground/ (optional OpenAI key). Glossary: ToolLoopAgent, stopWhen. Next: AGENTS.md / Cursor rules, or RAG-as-a-tool.
