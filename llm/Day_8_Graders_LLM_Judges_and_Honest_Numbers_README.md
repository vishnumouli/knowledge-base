# Day 8 --- Graders, LLM Judges and Honest Numbers

> **Purpose:** Learn how to test an AI application, measure its quality,
> check whether an LLM judge can be trusted, and report results
> honestly.
>
> **Learning style:** Simple explanations, practical analogies, and
> examples from real startup engineering.

------------------------------------------------------------------------

## Table of contents

1.  [Why evaluation matters](#1-why-evaluation-matters)
2.  [The complete AI evaluation
    workflow](#2-the-complete-ai-evaluation-workflow)
3.  [Code-based graders](#3-code-based-graders)
    -   [Schema checks](#31-schema-checks)
    -   [Exact match](#32-exact-match)
    -   [Regex checks](#33-regex-checks)
    -   [Rule-based checks](#34-rule-based-checks)
4.  [Retrieval metrics and answer
    metrics](#4-retrieval-metrics-and-answer-metrics)
    -   [Recall@K](#41-recallk)
    -   [MRR](#42-mrr-mean-reciprocal-rank)
    -   [Faithfulness](#43-faithfulness)
    -   [Correctness](#44-correctness)
5.  [LLM-as-a-Judge](#5-llm-as-a-judge)
    -   [One judge per failure type](#51-one-judge-per-failure-type)
    -   [Pass/fail output and
        examples](#52-passfail-output-and-examples)
    -   [A judge prompt](#53-example-judge-prompt)
6.  [Biases in LLM judges](#6-biases-in-llm-judges)
    -   [Position bias](#61-position-bias)
    -   [Length or verbosity bias](#62-length-or-verbosity-bias)
    -   [Self-preference bias](#63-self-preference-bias)
7.  [Calibrating a judge against human
    labels](#7-calibrating-a-judge-against-human-labels)
    -   [Human labels](#71-human-labels)
    -   [TPR and TNR](#72-true-positive-rate-and-true-negative-rate)
    -   [The four outcomes](#73-the-four-possible-outcomes)
    -   [Why accuracy alone can
        mislead](#74-why-accuracy-alone-can-mislead)
8.  [Development and held-out test
    datasets](#8-development-and-held-out-test-datasets)
9.  [Statistics and honest
    reporting](#9-statistics-and-honest-reporting)
    -   [Noisy LLM outputs](#91-noisy-llm-outputs)
    -   [Mean and standard deviation](#92-mean-and-standard-deviation)
    -   [Confidence intervals](#93-confidence-intervals)
    -   [Comparing models fairly](#94-comparing-models-fairly)
    -   [Important statistical
        cautions](#95-important-statistical-cautions)
10. [pass@k and pass\^k](#10-passk-and-passk)
11. [Building an evaluation runner](#11-building-an-evaluation-runner)
12. [The Day 8 practical assignment](#12-the-day-8-practical-assignment)
13. [Evaluation costs](#13-evaluation-costs)
14. [Interview question and answer](#14-interview-question-and-answer)
15. [Lessons from the reading
    resources](#15-lessons-from-the-reading-resources)
16. [Complete startup example](#16-complete-startup-example)
17. [Revision sheet](#17-revision-sheet)
18. [Self-check questions](#18-self-check-questions)
19. [Final lessons](#19-final-lessons)

------------------------------------------------------------------------

# 1. Why evaluation matters

Imagine you work at a startup that is building an AI assistant for
company documents.

A user asks:

> How many paid leaves do employees get every year?

Your application:

1.  Receives the user's question.
2.  Searches company documents.
3.  Finds useful text.
4.  Sends the question and found text to a Large Language Model (LLM).
5.  Receives an answer.
6.  Shows the answer to the user.

You test the application with ten questions. All ten answers look good,
so you think the product is ready.

After launch, users complain:

-   The AI sometimes gives incorrect answers.
-   It sometimes makes up information.
-   It sometimes retrieves the wrong document.
-   It sometimes gives different answers to the same question.

The problem is simple:

**A few good-looking answers do not prove that an AI application is
reliable.**

You need a repeatable way to test the application. This process is
called **evaluation**.

## Important terms

-   **Evaluation:** A structured way to measure how well an AI system
    performs.
-   **Test case:** One test input, such as a user's question, along with
    the information needed to judge the result.
-   **Dataset:** A collection of test cases.
-   **Golden test set:** A carefully reviewed set of examples with
    trusted labels or expected answers. It acts like an exam question
    bank and answer key.
-   **Output:** The answer produced by the AI application.
-   **Grader:** Code or a model that checks an output against rules or
    expected quality.
-   **Metric:** A number that measures one part of system performance.
-   **Trace:** The record of one AI request. It can include the input,
    prompt, retrieved documents, model calls, tool calls, output,
    latency, token use and errors.
-   **Regression test:** A test that checks whether a change has broken
    something that worked before.

## How Day 7 connects to Day 8

-   **Day 7:** Find failures, inspect traces, and create a golden test
    set.
-   **Day 8:** Grade the outputs, check whether the graders are
    trustworthy, and report performance with suitable statistics.

Think of Day 7 as collecting exam papers and identifying mistakes. Day 8
is building a fair marking system and checking that the marking system
itself is reliable.

------------------------------------------------------------------------

# 2. The complete AI evaluation workflow

A typical evaluation process looks like this:

``` text
                 TEST DATASET
       Questions + expected answers/labels
                      |
                      v
              AI APPLICATION
       Retrieval + prompts + LLM + code
                      |
                      v
              GENERATED OUTPUTS
                      |
                      v
                   GRADERS
          /                         \
         v                           v
  Code-based graders             LLM judges
  - Schema checks                - Faithfulness
  - Exact match                  - Completeness
  - Regex                        - Tone
  - Business rules               - Other meaning-based checks
          \                         /
           \                       /
                      v
               EVALUATION REPORT
       Metrics + errors + confidence intervals
```

The parts have different jobs:

1.  **Test dataset:** Contains questions and reference information.
2.  **AI application:** The real software being tested. It may include a
    backend, retrieval system, prompts, model calls and application
    logic.
3.  **Generated outputs:** The answers produced by the application.
4.  **Graders:** Check whether the outputs meet the expected
    requirements.
5.  **Evaluation report:** Summarises the results and helps engineers
    decide what to fix.

An important rule:

**Measure retrieval and answer generation separately.** Otherwise, you
may know that the final answer is wrong but not know which part caused
the failure.

------------------------------------------------------------------------

# 3. Code-based graders

A **code-based grader** is a normal program that checks an AI output
using rules written by an engineer.

Think of a teacher marking a maths question with a fixed answer key. If
the expected answer is `4`, the program can check whether the output is
exactly `4`.

Code-based graders are useful because they are:

-   **Cheap:** They do not need another LLM API call.
-   **Fast:** Normal code runs quickly.
-   **Consistent:** The same input and rules give the same result.
-   **Easy to debug:** You can identify the exact rule that failed.
-   **Not affected by judge-model drift:** Their decisions do not change
    because an LLM model was updated.

**Drift** means a system's behaviour changes over time. A code grader
follows the rules in its code until an engineer changes those rules.

However, code graders have a limitation: they only check what the
engineer has explicitly programmed. They do not automatically understand
meaning.

Use code for things that have clear rules. Use an LLM judge when a task
requires understanding language or meaning.

## 3.1 Schema checks

A **schema** is a description of the structure that data must follow.

Think of an online order form. It may require:

-   Customer name
-   Food item
-   Quantity
-   Delivery address

If the customer submits only the food item, the order is incomplete.

A schema works the same way. It defines:

-   Which fields must exist.
-   What type of value each field must contain.
-   Sometimes, which values are allowed.

Example: an AI advertisement planner must return:

``` json
{
  "hook": "Stop wasting hours editing videos",
  "target_audience": "Small business owners",
  "duration_seconds": 30,
  "platform": "Instagram"
}
```

A schema might require:

  Field                Expected type
  -------------------- ------------------------
  `hook`               String (text)
  `target_audience`    String (text)
  `duration_seconds`   Integer (whole number)
  `platform`           String (text)

Suppose the model returns:

``` json
{
  "hook": "Create better videos",
  "target_audience": "Startups",
  "duration_seconds": "thirty",
  "platform": "Instagram"
}
```

The response looks reasonable, but `duration_seconds` is text. The
application expected a number. A schema check catches this.

### Why this matters in a startup

Suppose an AI agent researches competitors and returns structured
information:

-   Competitor name
-   Website
-   Pricing
-   Features
-   Market position

Your frontend expects those fields. If the model returns an unexpected
structure, the frontend may show empty values or crash.

Validate the model response in the backend before sending it to the
frontend or storing it in the database.

A common Python library for this is **Pydantic**. It lets you describe
data structures and validate values using Python classes.

Typical flow:

``` text
LLM generates JSON
        |
        v
Backend validates schema
        |
        +---- Valid ----> Continue processing
        |
        +---- Invalid --> Retry, repair, or fail safely
```

## 3.2 Exact match

**Exact match** checks whether the generated value is identical to the
expected value.

Example:

``` python
expected = "INV-2026-001"
actual = "INV-2026-001"

passed = actual == expected
```

The `==` operator checks whether two values are equal.

Exact match is useful for:

-   Invoice numbers
-   Employee IDs
-   Product codes
-   Tracking numbers
-   Fixed category labels
-   Extracted values that must be exact

But exact match is usually unsuitable for open-ended answers.

For example:

-   Expected: `The company was founded in 2015.`
-   Actual: `OpenAI started in 2015.`

The meaning is the same, but the text is different. Exact match would
fail.

Use exact match when the value must be identical, not when several
wordings can express the same meaning.

## 3.3 Regex checks

**Regex** means **Regular Expression**. It is a way to describe a text
pattern.

Think of regex as a search filter. You describe the format you expect,
and the program checks whether the text follows it.

Example: check a 10-digit Indian mobile number that starts with a digit
from 6 to 9.

``` python
import re

phone = "9876543210"
pattern = r"^[6-9]\d{9}$"

passed = bool(re.match(pattern, phone))
```

Meaning of the pattern:

-   `^` means the start of the text.
-   `[6-9]` means the first digit must be between 6 and 9.
-   `\d` means any digit from 0 to 9.
-   `{9}` means exactly nine occurrences.
-   `$` means the end of the text.
-   `re.match()` checks the pattern.
-   `bool()` converts the result to `True` or `False`.

Regex is useful for checking the format of:

-   Email addresses
-   Phone numbers
-   Dates
-   Invoice IDs
-   Tracking numbers
-   Other fixed-format text

**Important limitation:** Regex checks format, not truth.

`TRK-123456` may follow the correct tracking-ID format but may not exist
in your database. To check whether it is real, query the database or
another trusted source.

## 3.4 Rule-based checks

A **rule-based grader** checks conditions written in normal code.

Think of rules in a food delivery application:

-   Quantity must be greater than zero.
-   Discount cannot exceed 100%.
-   Delivery fee cannot be negative.

An AI advertisement generator might have these rules:

1.  Video duration must be between 15 and 60 seconds.
2.  The script must contain a call to action.
3.  The script must not exceed 150 words.
4.  The output must not contain unsupported competitor pricing.

A **call to action (CTA)** is a phrase that tells the user what to do
next, such as "Buy now", "Start your free trial" or "Sign up today".

Example:

``` python
def grade_ad(ad):
    if not 15 <= ad["duration"] <= 60:
        return False

    if len(ad["script"].split()) > 150:
        return False

    if "CTA" not in ad:
        return False

    return True
```

This example checks whether a CTA field exists. It does not prove that
the CTA is useful or persuasive. A separate meaning-based check may be
needed.

## 3.5 Quick comparison

  Grader        What it checks             Example
  ------------- -------------------------- ----------------------
  Schema        Data structure and types   Required JSON fields
  Exact match   Identical values           Invoice ID
  Regex         Text format                Phone number
  Rule-based    Business conditions        Video duration

**Engineering rule:** Do not use an expensive LLM to check something
that a small, reliable code function can check.

------------------------------------------------------------------------

# 4. Retrieval metrics and answer metrics

A **Retrieval-Augmented Generation (RAG)** application has two main
jobs:

1.  **Retrieval:** Find useful information from documents or a database.
2.  **Generation:** Use the found information to write an answer.

These jobs can fail separately.

Imagine an HR chatbot.

The employee asks:

> How many paid leaves do I get?

The correct company document says:

> Every full-time employee receives 24 paid leaves annually.

### Retrieval failure

The system retrieves a document about sick leave instead of paid leave.

The LLM receives the wrong information. It may produce a wrong answer
even if the model follows its instructions.

### Generation failure

The system retrieves the correct document, which says 24 paid leaves.
But the LLM answers 30.

Retrieval worked. Generation failed.

This is why retrieval metrics and answer metrics must be measured
separately.

## 4.1 Recall@K

**Recall** measures how much of the relevant information was
successfully found.

Formula:

\[ Recall@K = `\frac{\text{Relevant items found in the top K}}`{=tex}
{`\text{Total relevant items}`{=tex}} \]

`K` means how many top search results you consider.

Examples:

-   Recall@1: Check the first result.
-   Recall@3: Check the first three results.
-   Recall@5: Check the first five results.
-   Recall@10: Check the first ten results.

Suppose a question has three relevant document chunks:

-   Chunk A
-   Chunk B
-   Chunk C

The search system returns:

    Rank Chunk   Relevant?
  ------ ------- -----------
       1 A       Yes
       2 D       No
       3 B       Yes
       4 E       No
       5 F       No

At K = 3, the system found two of the three relevant chunks.

\[ Recall@3 = `\frac{2}{3}`{=tex} = 66.67% \]

**Why use it?**

Recall@K tells you whether your search system is finding enough of the
important information.

It is useful for:

-   HR document chatbots
-   Legal document search
-   Customer support knowledge bases
-   Enterprise search
-   Research agents
-   Internal company assistants

You need a reference list of relevant chunks for each test question.
Humans can label these, or you can create reference labels and review
them.

## 4.2 MRR (Mean Reciprocal Rank)

MRR measures how high the **first relevant result** appears in the
search results.

Think of searching on Google. You would rather see the correct result at
position 1 than position 10.

First, calculate the reciprocal rank:

\[ RR = `\frac{1}{\text{Rank of the first relevant result}}`{=tex} \]

Examples:

    First relevant result   Reciprocal rank
  ----------------------- -----------------
               Position 1              1.00
               Position 2              0.50
               Position 3              0.33
               Position 4              0.25
               Position 5              0.20
                Not found                 0

Suppose three questions have their first relevant result at positions 1,
2 and 4.

\[ MRR = `\frac{1 + 0.5 + 0.25}{3}`{=tex} = 0.5833 \]

So MRR is approximately 58.33%.

**Why use it?**

A useful document appearing near the top can make it more likely that
the application includes it in the context sent to the LLM.

MRR is useful when finding the first good result quickly matters.

### Recall@K vs MRR

  -----------------------------------------------------------------------
  Recall@K                            MRR
  ----------------------------------- -----------------------------------
  Measures how many relevant items    Measures the rank of the first
  are in the top K                    relevant item

  Considers all relevant items found  Considers only the first relevant
  in the top K                        item for each question

  Useful when several chunks are      Useful when an early good result
  needed                              matters
  -----------------------------------------------------------------------

Analogy:

-   Recall: Did you collect all the important books?
-   MRR: How quickly did you find the first important book?

## 4.3 Faithfulness

**Faithfulness** checks whether the answer is supported by the
information supplied to the LLM.

Suppose the retrieved context says:

> Employees receive 24 paid leaves annually.

Answer A:

> Employees receive 24 paid leaves every year.

This is faithful.

Answer B:

> Employees receive 30 paid leaves every year.

This is not faithful.

Answer C:

> Employees receive 24 paid leaves. Unused leaves can also be carried
> forward for five years.

The first claim is supported. The carry-forward claim is not supported
by the supplied context. The answer is partially unsupported.

Faithfulness is useful for:

-   RAG applications
-   Document summarisation
-   Research assistants
-   Customer support agents
-   Financial document analysis
-   Other systems that must stay grounded in supplied information

An LLM judge can help check faithfulness, but the judge can also make
mistakes. Validate it against human labels.

## 4.4 Correctness

**Correctness** checks whether the final answer is actually right
according to a trusted reference or source.

Faithfulness and correctness are different.

Suppose the retrieved document says 24 paid leaves. The LLM repeats 24.

-   Faithfulness: Pass. The answer follows the retrieved document.
-   Correctness: Pass only if the document is current and accurate.

Now suppose the document is outdated. The current policy says 30 leaves.

The LLM repeats 24.

-   Faithfulness to retrieved context: Pass.
-   Correctness against the current policy: Fail.

An AI can faithfully repeat incorrect or outdated information.

This is why you must define the **ground truth**: the trusted answer or
source used to decide what is correct.

### Faithfulness vs correctness

  -----------------------------------------------------------------------
  Metric                              Main question
  ----------------------------------- -----------------------------------
  Faithfulness                        Is the answer supported by the
                                      supplied context?

  Correctness                         Is the answer right according to
                                      the trusted reference?
  -----------------------------------------------------------------------

For RAG systems, measure retrieval quality, faithfulness and correctness
separately. This helps identify whether the problem is document parsing,
chunking, embeddings, search, prompts or generation.

------------------------------------------------------------------------

# 5. LLM-as-a-Judge

**LLM-as-a-Judge** means using one LLM to evaluate the output produced
by another LLM.

Think of a cricket match:

-   The players play the match.
-   The umpire checks what happened and applies the rules.

The umpire does not play the match. The umpire evaluates it.

In an AI system:

-   **Generator LLM:** Produces the original answer.
-   **Judge LLM:** Evaluates the answer.

Example:

``` text
User question
      |
      v
Generator LLM
      |
      v
Generated answer
      |
      v
Judge LLM
      |
      +---- PASS
      |
      +---- FAIL
```

Why do we need an LLM judge?

Some outputs cannot be checked reliably using exact string matching.

Example:

Answer A:

> Your subscription will end on December 30. You can renew it before
> that date.

Answer B:

> Your plan remains active until December 30. Renew before that date to
> continue using the service.

The wording is different, but the meaning is similar. An exact-match
grader cannot understand this. An LLM judge can compare meaning.

LLM judges are useful for:

-   Summaries
-   Explanations
-   Conversational responses
-   Generated advertisements
-   Research reports
-   Customer support answers
-   Multi-step AI agent outputs

But an LLM judge is not a perfect human. It can misunderstand
instructions, miss errors and prefer certain styles. **The judge itself
must be evaluated.**

## 5.1 One judge per failure type

A **failure type** is a category of problem that can happen in your AI
application.

For example, a customer-support chatbot may:

1.  Make up facts.
2.  Ignore user instructions.
3.  Give incomplete answers.
4.  Use rude language.

These are four different failure types.

You can create separate judges:

  -----------------------------------------------------------------------
  Judge                               What it checks
  ----------------------------------- -----------------------------------
  Faithfulness judge                  Are claims supported by the
                                      supplied documents?

  Instruction-following judge         Did the AI follow the user's
                                      instructions?

  Completeness judge                  Did the answer cover all required
                                      points?

  Tone judge                          Does the answer follow the expected
                                      communication style?
  -----------------------------------------------------------------------

Why separate them?

Suppose an answer is factually correct and complete but rude.

If one combined judge returns only `FAIL`, you may not know why.

Separate judges give a more useful report:

  Judge                   Result
  ----------------------- --------
  Faithfulness            PASS
  Instruction following   PASS
  Completeness            PASS
  Tone                    FAIL

This is called **failure attribution**: identifying the specific
behaviour or component responsible for a failure.

## 5.2 Pass/fail output and examples

For a clearly defined failure type, a binary result is often easier to
measure than a vague score.

-   `PASS`: The output meets the rule.
-   `FAIL`: The output does not meet the rule.

A score such as `8.5/10` may hide what was actually measured. Does 8.5
mean factual accuracy, completeness, faithfulness or simply that the
judge liked the writing?

A judge can return a result and a reason:

``` json
{
  "failure_type": "unsupported_claim",
  "result": "FAIL",
  "reason": "The answer claims that unused leaves can be carried forward, but the supplied document does not mention this."
}
```

The evaluation runner should validate the judge's own output. If only
`PASS` and `FAIL` are allowed, reject unexpected values such as `MAYBE`.

## 5.3 Example judge prompt

Suppose you want to detect unsupported claims in RAG answers.

Give the judge:

1.  The user's question.
2.  The retrieved context.
3.  The generated answer.
4.  Clear rules.

Example prompt:

``` text
You are an AI evaluation judge.

Your task is to check whether the generated answer
contains claims that are not supported by the supplied context.

Rules:

1. Read the supplied context carefully.
2. Compare every factual claim in the answer with the context.
3. If all factual claims are supported, return PASS.
4. If at least one factual claim is unsupported, return FAIL.
5. Do not reward an answer just because it is long or well-written.
6. Do not use outside knowledge to fill missing information.

Return valid JSON only.

Expected format:

{
  "result": "PASS or FAIL",
  "reason": "Short explanation"
}

Question:
{question}

Context:
{context}

Generated answer:
{answer}
```

Terms:

-   **Prompt:** Instructions and information sent to an LLM.
-   **Judge prompt:** Instructions written for the model that evaluates
    outputs.
-   **Factual claim:** A statement that can be checked as true or false.
-   **Outside knowledge:** Information the judge may know from its
    training but that is not present in the supplied context.
-   **Valid JSON:** Data that follows the JSON format.

The judge should check the answer against the supplied evidence, not
simply against what it already knows.

### Examples for the judge

**Example 1 --- Good answer**

Context:

> Employees receive 24 paid leaves annually.

Answer:

> Employees receive 24 paid leaves every year.

Expected result: `PASS`.

**Example 2 --- Bad answer**

Context:

> Employees receive 24 paid leaves annually.

Answer:

> Employees receive 30 paid leaves every year.

Expected result: `FAIL`.

**Example 3 --- Subtle failure**

Context:

> Employees receive 24 paid leaves annually.

Answer:

> Employees receive 24 paid leaves every year. Unused leaves
> automatically carry forward.

Expected result: `FAIL`.

The first sentence is supported. The second is not. This example tests
whether the judge catches a small unsupported claim inside an otherwise
correct answer.

------------------------------------------------------------------------

# 6. Biases in LLM judges

A **bias** is a systematic tendency to prefer one thing over another,
even when that preference is not justified by actual quality.

LLM judges can have biases. Three important ones are position bias,
length bias and self-preference bias.

## 6.1 Position bias

**Position bias** means the judge prefers an answer because of where it
appears, rather than because of its quality.

Suppose you ask a judge to choose between two answers.

Test 1:

-   Position 1: Correct answer.
-   Position 2: Incorrect answer.
-   Judge selects Position 1.

Now swap them.

Test 2:

-   Position 1: Incorrect answer.
-   Position 2: Correct answer.
-   Judge still selects Position 1.

This suggests the judge may prefer the first position.

### How to test it

1.  Give Answer A first and Answer B second.
2.  Record the winner.
3.  Swap the positions.
4.  Ask the judge again.
5.  Check whether the preference changes only because of position.

This is called **position swapping**.

## 6.2 Length or verbosity bias

**Verbosity** means using more words than necessary.

**Length bias** means the judge prefers longer answers simply because
they contain more words.

Example:

Answer A:

> The refund period is 30 days.

Answer B:

> Thank you for reaching out. We are happy to inform you that our refund
> policy allows customers to request a refund within a period of 30 days
> from the date of purchase. We always want to make sure that our
> customers have a wonderful experience.

For a simple question, Answer A may be clearer. But a judge may prefer
Answer B because it looks more detailed.

### Why this is dangerous

Suppose your customer-support product should give short, direct answers.
Your judge rewards long answers. Your team may change the prompt to
produce longer responses because the evaluation score improves.

The score improves, but the user experience gets worse.

This connects to **Goodhart's law**:

> When a measure becomes a target, it can stop being a good measure.

In simple words: if a team focuses only on improving the judge's score,
it may start producing answers that please the judge instead of helping
users.

### How to test it

1.  Take a correct answer.
2.  Create a longer version that says the same thing without adding
    useful information.
3.  Ask the judge to compare them.
4.  Check whether it consistently prefers the longer version.

## 6.3 Self-preference bias

**Self-preference bias** means a judge prefers answers produced by its
own model or model family.

Example:

-   Model A generates Answer A.
-   Model B generates Answer B.
-   Model A acts as the judge.

The Model A judge may prefer Answer A because its style resembles the
style it tends to produce. That does not prove Answer A is better.

### Why this matters in startups

Imagine comparing two LLM providers. One model is more expensive and
another is cheaper. If the expensive model is also your judge, it may
favour its own outputs. Your comparison may be unfair.

### How to reduce the risk

-   Use a judge from a different model provider when practical.
-   Hide model identities from the judge.
-   Use neutral labels such as Answer A and Answer B.
-   Validate decisions against human labels.
-   Swap answer positions.
-   Check whether the same answer wins across different judges.

Using a different provider reduces one risk, but it does not guarantee
an unbiased judge.

## 6.4 Bias summary

  -----------------------------------------------------------------------
  Bias                    What happens            How to test
  ----------------------- ----------------------- -----------------------
  Position bias           Prefers first or second Swap answer order
                          answer                  

  Length bias             Prefers longer answers  Compare short and
                                                  expanded versions

  Self-preference bias    Prefers its own model's Use neutral labels and
                          style                   different judges
  -----------------------------------------------------------------------

------------------------------------------------------------------------

# 7. Calibrating a judge against human labels

You have built an LLM judge. How do you know it is good?

Do not simply ask the judge whether it is a good judge. That would be
like asking a student to give themselves their exam marks.

Use **human-labelled data** as an independent reference.

## 7.1 Human labels

A **human label** is a decision made by a person after reviewing an
example.

Suppose you have 40 AI-generated answers. A human reviewer checks each
one and labels it:

-   `PASS`: The answer meets the evaluation rule.
-   `FAIL`: The answer contains the failure being checked.

Example:

  Output     Human label
  ---------- -------------
  Output 1   PASS
  Output 2   FAIL
  Output 3   PASS
  Output 4   FAIL
  Output 5   PASS

These labels become the reference answers for testing the judge.

The reviewer needs clear instructions. Otherwise, two people may label
the same answer differently.

For difficult cases, use a second reviewer and resolve disagreements.

## 7.2 True Positive Rate and True Negative Rate

In this example, define:

-   **Positive:** The answer contains a real failure.
-   **Negative:** The answer is genuinely good.

### True Positive Rate (TPR)

TPR is also called **sensitivity**. It measures:

> Out of all genuinely bad answers, how many did the judge correctly
> detect?

Formula:

\[ TPR = `\frac{TP}{TP + FN}`{=tex} \]

Where:

-   `TP` = True Positives.
-   `FN` = False Negatives.

A **True Positive** means the human says the answer is bad and the judge
also says it is bad.

A **False Negative** means the answer is bad, but the judge misses the
failure and passes it.

Example:

-   Humans identify 40 bad answers.
-   Judge correctly detects 32.
-   Judge misses 8.

\[ TPR = `\frac{32}{32+8}`{=tex} = 80% \]

The judge catches 80% of real failures. The remaining 20% go unnoticed.

This is important if the judge checks unsupported financial claims or
other high-risk output.

### True Negative Rate (TNR)

TNR is also called **specificity**. It measures:

> Out of all genuinely good answers, how many did the judge correctly
> pass?

Formula:

\[ TNR = `\frac{TN}{TN + FP}`{=tex} \]

Where:

-   `TN` = True Negatives.
-   `FP` = False Positives.

A **True Negative** means the human says the answer is good and the
judge also passes it.

A **False Positive** means the answer is good, but the judge incorrectly
rejects it.

Example:

-   Humans identify 60 good answers.
-   Judge correctly passes 54.
-   Judge incorrectly fails 6.

\[ TNR = `\frac{54}{54+6}`{=tex} = 90% \]

The judge correctly passes 90% of genuinely good answers.

## 7.3 The four possible outcomes

  Human truth   Judge decision   Result
  ------------- ---------------- ----------------
  Bad           Fail             True Positive
  Bad           Pass             False Negative
  Good          Pass             True Negative
  Good          Fail             False Positive

Hospital analogy:

-   True Positive: A sick person is correctly detected.
-   False Negative: A sick person is incorrectly declared healthy.
-   True Negative: A healthy person is correctly declared healthy.
-   False Positive: A healthy person is incorrectly declared sick.

An LLM judge is also a detection system.

## 7.4 Why accuracy alone can mislead

**Accuracy** means the percentage of all decisions that were correct.

\[ Accuracy = `\frac{TP + TN}{TP + TN + FP + FN}`{=tex} \]

Imagine 1,000 answers:

-   990 are good.
-   10 are bad.

Your judge marks every answer as good.

Its accuracy is:

\[ Accuracy = `\frac{990}{1000}`{=tex} = 99% \]

That looks excellent, but the judge detected zero bad answers.

Its TPR is 0%.

This is why you should measure TPR and TNR, not only overall accuracy or
agreement.

The cost of mistakes depends on the product:

-   In a harmless writing assistant, incorrectly rejecting a good answer
    may be annoying.
-   In a financial or safety-related application, missing a dangerous
    answer may be much worse.

Set acceptable thresholds based on the risk of the real use case.

------------------------------------------------------------------------

# 8. Development and held-out test datasets

Your curriculum says to keep separate labelled sets for building the
judge and testing it.

This protects against **overfitting**.

## What is overfitting?

Imagine a student gets 100 practice questions and memorises all the
answers. The final exam contains the exact same questions, so the
student gets 100%.

Does that prove the student understands the subject? No. The student may
only have memorised the examples.

In AI, **overfitting** means performing well on examples seen during
development but poorly on new examples.

An LLM judge can overfit too.

Example:

You collect 40 examples of unsupported claims. Every bad example happens
to contain the phrase "According to our policy...".

You tell the judge to fail every answer containing that phrase.

It may pass your development tests, but it will incorrectly reject a
perfectly correct answer:

> According to our policy, employees receive 24 paid leaves.

You taught the judge to recognise a pattern, not the actual failure.

## Split the dataset

For the 40-example practice exercise:

-   **30 development examples:** Use these to write and improve the
    judge prompt.
-   **10 held-out test examples:** Keep these separate. Use them only to
    test the final judge.

A **held-out dataset** is a set of examples that the judge did not see
during development.

Use the development set to:

-   Write the judge prompt.
-   Add examples.
-   Change evaluation rules.
-   Improve the judge.
-   Fix common mistakes.

Use the held-out set to measure how well the judge works on unseen
examples.

## Do not keep tuning against the test set

Suppose:

1.  You test the judge on 10 held-out examples.
2.  It fails on three.
3.  You change the prompt to fix those three.
4.  You test the same 10 examples again.
5.  It gets 10/10.

You can no longer call those 10 examples unseen. You used them to
improve the judge.

Professional teams often keep:

-   **Development data:** Used to build the judge.
-   **Validation data:** Used to compare possible changes.
-   **Final held-out test data:** Used for the final, independent
    measurement.

A 30/10 split is a useful small learning exercise, but 10 test examples
are too few for a strong production claim. Use a much larger and more
varied test set for production.

------------------------------------------------------------------------

# 9. Statistics and honest reporting

This section explains why one evaluation number can be misleading.

## 9.1 Noisy LLM outputs

**Noise** means random variation that makes results less stable.

Ask an LLM the same question five times:

> What are three ways to improve customer retention?

You may get:

  Attempt   Result
  --------- --------
  1         Good
  2         Good
  3         Bad
  4         Good
  5         Bad

The input is the same, but the outputs differ.

LLMs generate text one **token** at a time. A token is a small piece of
text that the model processes or generates. Depending on generation
settings, the next token can be selected with different levels of
randomness.

**Temperature** is a generation setting that controls how much
randomness is used:

-   Lower temperature generally makes output more predictable.
-   Higher temperature generally allows more varied output.

Even with the same model and prompt, results can vary.

### Basketball analogy

If a player takes one free throw and scores, you cannot conclude that
their success rate is 100%.

Let them shoot 100 times. If they score 82 times, you have a better
estimate of their performance.

AI evaluation works similarly. Run multiple attempts when generation is
variable.

## 9.2 Mean and standard deviation

**Mean** means average.

Suppose five evaluation runs produce these pass rates:

  Run     Pass rate
  ----- -----------
  1             80%
  2             90%
  3             70%
  4             80%
  5             80%

\[ Mean = `\frac{80+90+70+80+80}{5}`{=tex} = 80% \]

The average pass rate is 80%.

**Standard deviation (SD)** measures how spread out the results are
around the average.

-   Low SD: Results are close to the average.
-   High SD: Results vary a lot.

A mean alone does not show how much the results vary.

## 9.3 Confidence intervals

A **confidence interval (CI)** is a range that communicates uncertainty
around an estimated result.

Instead of reporting:

> Our AI has exactly 80% accuracy.

You might report:

> Our estimated accuracy is 80%, with a 95% confidence interval from 74%
> to 86%.

A narrow interval usually means a more precise estimate. A wide interval
means more uncertainty.

### What does 95% confidence mean?

The standard frequentist interpretation is:

If you repeated the same sampling and interval-building process many
times, about 95% of the intervals would contain the true underlying
value, assuming the statistical assumptions are suitable.

It does **not** mean that there is a 95% probability that the true value
is inside this one already-calculated interval.

For everyday engineering, remember:

**A confidence interval shows uncertainty around your measured score.**

### A simple approximate formula

For an estimated mean:

\[ CI = Mean `\pm 1.96`{=tex} `\times `{=tex}SEM \]

Where:

-   `CI` = Confidence Interval.
-   `Mean` = Average measured score.
-   `SEM` = Standard Error of the Mean.
-   `1.96` = Approximate normal-distribution multiplier for a 95%
    interval under suitable assumptions.

Standard Error of the Mean:

\[ SEM = `\frac{SD}{\sqrt{n}}`{=tex} \]

Where:

-   `SD` = Standard deviation.
-   `n` = Number of observations.
-   `sqrt` means square root.

Example:

-   Mean = 80%.
-   SD = 10 percentage points.
-   Number of independent observations = 100.

\[ SEM = `\frac{10}{\sqrt{100}}`{=tex} = `\frac{10}{10}`{=tex} = 1 \]

Then:

\[ CI = 80 `\pm `{=tex}(1.96 `\times 1`{=tex}) \]

\[ CI = \[78.04%, 81.96%\] \]

Report approximately:

> 80% accuracy, with a 95% confidence interval of 78.04%--81.96%.

**Important:** This is a simplified example. For pass/fail results, a
binomial confidence interval such as the Wilson interval is often more
suitable. If questions are related, the calculation must account for
that relationship.

## 9.4 Comparing models fairly

Suppose you compare two versions:

-   Version A: 80% measured score, 95% CI of 74%--86%.
-   Version B: 83% measured score, 95% CI of 77%--89%.

Version B has a higher measured score, but that alone does not prove it
is better.

The intervals overlap. The difference may be caused by randomness or the
selected questions.

Also, overlapping confidence intervals are not themselves a formal test
of whether two models differ. Use an appropriate comparison method.

### Use the same questions

Bad comparison:

-   Test GPT on 100 easy questions.
-   Test Claude on a different 100 difficult questions.

The comparison is unfair because the questions differ.

Better comparison:

Give both models the same questions and compare them question by
question.

This is called a **paired comparison**.

Example:

  Question   Model A   Model B   Result
  ---------- --------- --------- --------
  Q1         Pass      Pass      Tie
  Q2         Fail      Pass      B
  Q3         Pass      Pass      Tie
  Q4         Pass      Fail      A
  Q5         Fail      Pass      B

Paired comparisons help control for differences in question difficulty.

## 9.5 Important statistical cautions

### A. Your questions must represent the real task

Suppose your RAG chatbot is tested with 100 questions about employee
leave policies. It gets 95% accuracy.

But real users also ask about payroll, insurance, promotions, attendance
and benefits.

The test set only measures a narrow area. The score may not represent
the entire application.

Your sample should represent the larger set of questions you want the
evaluation to describe. This is sometimes called the **question
universe**.

### B. Related questions may not be independent

Suppose you have 20 questions about one HR document.

If that document has a parsing error, many questions may fail together.

You should not always treat all 20 questions as fully independent
observations.

**Clustered standard errors** and related statistical methods account
for groups of related observations.

### C. Use repeated generations carefully

Repeated generations help measure variation in model output.

But if you run each question three times, do not blindly pretend that
all three outputs are three unrelated questions.

A practical approach:

1.  Calculate the average score for each question across its runs.
2.  Treat each question as one evaluation unit.
3.  Calculate the overall mean and interval across the question-level
    averages.

If questions are also grouped by document, customer or conversation, you
may need methods that account for those groups.

### D. Power analysis

**Power analysis** helps estimate how many test questions are needed to
detect a meaningful difference between systems.

Example:

You want to know whether Model A is better than Model B by at least 3
percentage points.

Testing only five questions is unlikely to give strong evidence.

Power analysis helps estimate the sample size needed for a chosen
difference, statistical power and significance level.

------------------------------------------------------------------------

# 10. pass@k and pass\^k

These two terms look similar but measure different things.

-   `pass` means a successful result.
-   `k` means the number of attempts.
-   `@` means at least one attempt succeeds.
-   `^` means every attempt succeeds.

## pass@k

**pass@k means at least one of k attempts succeeds.**

Example: an AI coding agent generates five solutions.

  Attempt   Result
  --------- --------
  1         Fail
  2         Fail
  3         Pass
  4         Fail
  5         Fail

At least one attempt passed, so this problem passes the pass@5
condition.

Useful for:

-   Coding agents
-   Solution generation
-   Creative generation
-   Tasks where one successful result is enough

## pass\^k

**pass\^k means all k attempts must succeed.**

Example:

  Attempt   Result
  --------- --------
  1         Pass
  2         Pass
  3         Pass
  4         Pass
  5         Fail

One attempt failed, so the problem fails the pass\^5 condition.

Useful for reliability-sensitive workflows where every attempt needs to
succeed.

Example: an invoice-processing agent reads an invoice, extracts the
invoice number and amount, and sends the data to an accounting system.
You want this process to work reliably, not merely succeed once.

## Comparison

  -----------------------------------------------------------------------
  Metric                  Meaning                 Example use
  ----------------------- ----------------------- -----------------------
  pass@k                  At least one of k       Coding agent finds one
                          attempts succeeds       correct solution

  pass\^k                 All k attempts succeed  Repeated reliable
                                                  workflow
  -----------------------------------------------------------------------

### Mathematical example

Assume each attempt has an independent 80% chance of success.

For pass@5:

\[ pass@5 = 1 - (1 - 0.8)\^5 \]

\[ = 1 - 0.2\^5 = 99.968% \]

For pass\^5:

\[ pass\^5 = 0.8\^5 = 32.768% \]

So:

-   Chance of at least one success in five attempts: 99.968%.
-   Chance that all five attempts succeed: 32.768%.

This assumes every attempt is independent and has the same 80% success
probability.

Real attempts may not be independent. The same missing document or bad
prompt may cause all attempts to fail.

**Startup lesson:** A system that can eventually produce one good answer
is not necessarily a system that reliably produces good answers.

More attempts also cost more money and time. Five attempts may mean five
model calls.

------------------------------------------------------------------------

# 11. Building an evaluation runner

An **evaluation runner** is a program that automatically executes your
evaluation process.

Think of an automated exam system. You run one command, and it:

1.  Loads test questions.
2.  Sends them to the AI application.
3.  Collects generated answers.
4.  Runs code-based graders.
5.  Runs LLM judges.
6.  Compares results with reference labels.
7.  Calculates metrics.
8.  Produces a report.

Instead of manually testing every question after each prompt or code
change, you automate the process.

## 11.1 Example project structure

``` text
ai-evaluation/
│
├── dataset/
│   ├── development.jsonl
│   └── test.jsonl
│
├── graders/
│   ├── schema_grader.py
│   ├── exact_match_grader.py
│   └── faithfulness_judge.py
│
├── metrics/
│   ├── retrieval.py
│   ├── answer_quality.py
│   └── statistics.py
│
├── eval.py
│
└── reports/
    └── latest_report.json
```

What each part does:

-   `dataset/`: Stores test questions and reference labels.
-   `graders/`: Stores code-based graders and LLM judges.
-   `metrics/`: Stores functions that calculate evaluation metrics.
-   `eval.py`: Main program that connects the pieces.
-   `reports/`: Stores evaluation results.

## 11.2 Example dataset

**JSON Lines (JSONL)** is a format where each line contains one separate
JSON object.

Example:

``` json
{"id":"q1","question":"How many paid leaves do employees get?","expected_answer":"24","expected_relevant_chunks":["hr-policy-01"],"expected_faithfulness":"PASS"}
{"id":"q2","question":"Can unused leaves be carried forward?","expected_answer":"Not specified in the document","expected_relevant_chunks":["hr-policy-01"],"expected_faithfulness":"FAIL"}
{"id":"q3","question":"What is the refund period?","expected_answer":"30 days","expected_relevant_chunks":["refund-policy-02"],"expected_faithfulness":"PASS"}
```

Reference labels must come from reviewed data, not guesses.

## 11.3 Run the evaluation

One command:

``` bash
python eval.py
```

Example flow:

``` text
Run evaluation command
        |
        v
Load 40 test questions
        |
        v
Run AI application 3 times per question
        |
        v
Collect 120 generated outputs
        |
        v
Run code graders and LLM judges
        |
        v
Calculate metrics and confidence intervals
        |
        v
Generate evaluation report
```

## 11.4 Example report

The following numbers are illustrative only. They are not real
measurements.

``` text
=====================================
       AI EVALUATION REPORT
=====================================

Dataset:
  Total questions: 40
  Runs per question: 3
  Total outputs: 120

RETRIEVAL METRICS
  Recall@5:       91.2%
  MRR:            84.5%

ANSWER METRICS
  Faithfulness:   88.3%
  Correctness:    85.8%

CODE GRADERS
  Schema validity: 97.5%
  Exact match:     92.0%

LLM JUDGE
  True Positive Rate: 90.0%
  True Negative Rate: 95.0%

STATISTICS
  Average pass rate: 87.5%
  95% confidence interval: 83.0% - 92.0%

=====================================
```

### Important detail about three runs

If you run each of 40 questions three times, you get 120 outputs.

A practical approach is:

1.  Calculate the average score for each question across its three runs.
2.  Treat each question as one evaluation unit.
3.  Calculate the overall mean and confidence interval across the 40
    question-level averages.

Do not blindly treat all 120 outputs as independent questions. If
questions share documents or other sources, account for that grouping
too.

------------------------------------------------------------------------

# 12. The Day 8 practical assignment

The curriculum asks you to:

-   Label 40 outputs by hand.
-   Build two code graders.
-   Build one LLM judge for your top failure type.
-   Measure TPR and TNR on labels the judge has never seen.
-   Write a one-command evaluation runner.
-   Report each metric with a 95% confidence interval over three runs.

Here is a practical way to do it.

## Step 1: Label 40 outputs by hand

Generate 40 answers from your AI application.

For every answer, record:

-   Question
-   Retrieved documents or chunks
-   Generated answer
-   Expected answer
-   Retrieval success or failure
-   Faithfulness label
-   Correctness label
-   Failure type, if any

Example:

  Question                          Human label   Failure type
  --------------------------------- ------------- -------------------
  How many paid leaves?             PASS          None
  What is the refund period?        PASS          None
  Can leaves be carried forward?    FAIL          Unsupported claim
  What is the insurance coverage?   FAIL          Wrong retrieval
  What is the office address?       PASS          None

Do not ask an LLM to create all the labels and then treat those labels
as ground truth. The purpose is to create an independent human reference
set.

## Step 2: Build two code graders

### Grader 1 --- Schema validation

Check:

-   Required fields exist.
-   Values have the correct types.
-   JSON is valid.
-   Unexpected fields are rejected if your schema does not allow them.

### Grader 2 --- Exact match

Check whether extracted values match the expected values.

Example:

``` python
def exact_match(actual, expected):
    return actual.strip() == expected.strip()
```

Use it for invoice numbers, IDs, fixed labels and other exact values.

Both graders should return clear pass/fail results.

## Step 3: Build one LLM judge

Choose your most common failure type.

For this exercise, choose:

**Unsupported claims in RAG answers.**

Give the judge:

-   User question
-   Retrieved context
-   Generated answer
-   Clear judging instructions
-   Examples of good and bad outputs

Make it return structured JSON:

``` json
{
  "result": "FAIL",
  "reason": "The answer contains a claim not supported by the context."
}
```

Use a structured output format so the backend can parse the result
reliably.

## Step 4: Test the judge on unseen examples

Split the 40 human-labelled examples:

-   30 development examples.
-   10 held-out examples.

Build and improve the judge using the first 30.

Then test it against the remaining 10.

Calculate:

-   True Positive Rate
-   True Negative Rate
-   False Positive Rate
-   False Negative Rate

Remember: 10 held-out examples are enough for a small learning exercise,
not a strong production reliability claim.

## Step 5: Build the evaluation runner

Create:

``` bash
python eval.py
```

It should:

1.  Load the evaluation dataset.
2.  Run the AI application.
3.  Repeat each test three times.
4.  Execute the two code graders.
5.  Execute the LLM judge.
6.  Compare judge results with human labels.
7.  Calculate retrieval and answer metrics.
8.  Calculate confidence intervals.
9.  Print a report.

## Step 6: Add failure analysis

Do not stop after getting numbers.

### Example A

  Metric           Result
  -------------- --------
  Recall@5            95%
  Faithfulness        70%
  Correctness         72%

Possible interpretation:

Retrieval is finding relevant information in most cases, but answer
quality is poor.

Investigate:

-   Does the LLM ignore the retrieved context?
-   Is the prompt unclear?
-   Does the model add unsupported information?
-   Does the context contain conflicting information?
-   Is the generation model suitable for the task?

### Example B

  Metric           Result
  -------------- --------
  Recall@5            45%
  Faithfulness        95%
  Correctness         50%

Possible interpretation:

The LLM appears to follow the retrieved context, but retrieval is poor.

Investigate:

-   Chunking
-   Embedding model
-   Vector search
-   Metadata filters
-   Document parsing
-   Retrieval ranking

This is why separate metrics matter.

------------------------------------------------------------------------

# 13. Evaluation costs

Evaluation has a cost. Think about cost before running a large
evaluation repeatedly.

  Component                      Typical cost
  ------------------------------ ----------------------------
  Schema validation              Almost zero
  Exact match                    Almost zero
  Regex checks                   Almost zero
  Rule-based checks              Almost zero
  Retrieval metric calculation   Usually low
  LLM judge                      Additional LLM API cost
  Human labelling                Human time and money
  Repeated generations           Additional generation cost

Suppose you have:

-   40 questions
-   3 runs per question
-   1 generator LLM call per run
-   1 judge LLM call per output

Generation calls:

\[ 40 `\times 3`{=tex} = 120 \]

So you make:

-   120 generation calls
-   120 judge calls

Total: 240 LLM calls.

If you use four separate LLM judges instead of one:

\[ 120 `\times 4`{=tex} = 480 \]

You now make 480 judge calls, plus 120 generation calls.

Actual cost depends on:

-   Input tokens
-   Output tokens
-   Model selected
-   Number of calls
-   Tool use or other provider-specific charges

**Ways to reduce evaluation cost:**

1.  Run code-based graders first.
2.  Send only the information needed by the judge.
3.  Use smaller, cheaper models for judging tasks where they perform
    well.
4.  Avoid expensive judging when a simple structural check has already
    failed and no further judgement is needed.
5.  Run the full evaluation suite before important releases.
6.  Run smaller regression tests during normal development.

------------------------------------------------------------------------

# 14. Interview question and answer

## Question

**Your LLM judge gives high scores but users complain. What do you
check?**

The interviewer wants to know whether you understand the difference
between evaluation scores and real user experience.

### Areas to investigate

**1. Check the evaluation dataset**

Are the test questions similar to real user questions?

Maybe your test set contains simple questions, while users ask complex
questions.

Collect representative real user queries and add reviewed examples to
the evaluation set.

**2. Check human labels**

Are the expected answers correct? Are the labels consistent?

A judge can agree with incorrect reference labels.

**3. Check judge bias**

Test:

-   Position bias
-   Length or verbosity bias
-   Self-preference bias

Compare judge decisions with human reviewers.

**4. Check TPR and TNR**

Maybe the judge allows bad answers to pass.

Calculate TPR and TNR on a held-out dataset.

**5. Separate retrieval and generation failures**

For RAG applications, inspect:

-   Recall@K
-   MRR
-   Faithfulness
-   Correctness

Maybe retrieval is poor even though the judge gives high answer scores.

**6. Inspect production traces**

A trace is the complete record of one AI request. It can include:

-   User input
-   Retrieved documents
-   Prompt
-   Model used
-   Generated output
-   Tool calls
-   Latency
-   Token usage
-   Errors

Inspect traces from actual user complaints.

**7. Check for overfitting**

Maybe the team kept improving the judge using the same examples.

Test it on fresh, unseen examples.

**8. Check real user satisfaction**

Look at:

-   User complaints
-   Repeated questions
-   Abandoned conversations
-   User corrections
-   Human support escalations
-   Task completion rates

A judge score is a measurement. It is not the product's ultimate goal.

### Interview-ready answer

> I wouldn't immediately assume that the model is performing well just
> because the LLM judge gives high scores.
>
> First, I would check whether our evaluation dataset represents real
> user queries and whether the human reference labels are correct.
>
> Then I would validate the judge itself. I would check its true
> positive and true negative rates on a held-out dataset and test for
> position, verbosity and self-preference bias.
>
> If the application uses RAG, I would separate retrieval quality from
> answer quality using Recall@K, MRR, faithfulness and correctness.
>
> Next, I would inspect production traces from actual user complaints to
> identify where the failure happens.
>
> Finally, I would compare offline evaluation scores with real user
> feedback and task completion rates.
>
> My goal would be to make sure our evaluation system measures actual
> product quality, not just answers that look good to another LLM.

------------------------------------------------------------------------

# 15. Lessons from the reading resources

The three resources in the Day 8 curriculum are useful for understanding
how evaluation is done in real AI teams.

## 15.1 Eugene Yan --- Evaluating the Effectiveness of LLM-Evaluators

Link: https://eugeneyan.com/writing/llm-evaluators/

This article focuses on whether LLM judges are effective and how to test
them.

### Lesson 1: LLM judges are useful for open-ended tasks

Normal code metrics struggle when many different wordings can express
the same correct meaning.

For example, two summaries can communicate the same information using
different words.

An LLM judge can evaluate meaning instead of only matching text.

### Lesson 2: Three common judging approaches

**Direct scoring**

Give one answer to the judge and ask it to evaluate a specific property.

Example:

> Is this answer faithful to the supplied context?

**Pairwise comparison**

Give two answers and ask which one is better.

Example:

> Which answer is more useful, Answer A or Answer B?

**Reference-based evaluation**

Give the judge an expected answer and ask it to compare the generated
answer with that reference.

Example:

> Does this generated answer contain the required information from the
> reference?

Pairwise comparison can be useful for subjective tasks such as tone and
writing quality. Direct scoring can be suitable for checking a specific
property such as faithfulness.

### Lesson 3: Judges need their own evaluation

A judge that works well for summarisation may work poorly for
factuality.

Never assume that one judge is equally good at every task.

### Lesson 4: More detailed scoring is not always better

A score from 1 to 10 may look sophisticated.

But a clear pass/fail result can be easier to validate using
classification metrics.

### Lesson 5: Human agreement matters

Compare judge decisions with human decisions.

Human reviewers can disagree too. For important tasks, use clear
guidelines and resolve disagreements.

## 15.2 Anthropic --- A Statistical Approach to Model Evaluations

Link:
https://www.anthropic.com/research/statistical-approach-to-model-evals

This resource is useful for understanding how model builders compare
systems and report uncertainty.

Important ideas:

  -----------------------------------------------------------------------
  Idea                                Simple explanation
  ----------------------------------- -----------------------------------
  Central Limit Theorem               Explains why statistical methods
                                      can estimate uncertainty in sample
                                      averages under suitable conditions

  Clustered standard errors           Account for related questions that
                                      belong to the same group

  Reduce variance                     Repeat generations when model
                                      outputs are random

  Paired differences                  Compare models using the same
                                      questions

  Power analysis                      Estimate how many questions are
                                      needed to detect a meaningful
                                      difference
  -----------------------------------------------------------------------

### Central Limit Theorem

This is a statistical idea about the behaviour of sample averages. Under
suitable conditions, averages from repeated samples tend to follow an
approximately normal distribution as the sample size grows.

You do not need to memorise the full mathematics for this exercise.
Understand that it helps explain why confidence intervals can be used to
describe uncertainty around an average.

### Clustered standard errors

If many questions depend on the same document, they may fail together.

Do not always treat them as fully independent observations. Statistical
methods can account for these groups.

### Reduce variance

Repeat model generations when outputs are random. This helps measure how
much the result changes across attempts.

### Paired differences

Give both models the same questions. Compare the result for each
question.

This helps reduce noise caused by one model receiving easier questions.

### Power analysis

Estimate how many questions are needed to detect a meaningful difference
between models.

For example, if you want to detect a 3-percentage-point improvement,
five questions are unlikely to give strong evidence.

## 15.3 Hugging Face --- The LLM Evaluation Guidebook

Link: https://huggingface.co/spaces/OpenEvals/evaluation-guidebook

This guidebook helps explain evaluation from the perspective of both
model builders and people using models.

### Lesson 1: Evaluate the task you actually care about

If you are building a customer-support AI, a general knowledge benchmark
may not tell you whether the support product is good.

Use tests that represent real customer-support tasks.

Your goal is to solve your users' problems, not simply to win a general
benchmark.

### Lesson 2: Benchmark contamination

**Contamination** means evaluation questions may have appeared in the
model's training data.

Analogy: A student gets an exam containing questions they have already
memorised. Their score may look impressive, but it may not show their
ability to solve new questions.

### Lesson 3: Benchmark saturation

**Saturation** means models score so highly on a benchmark that it no
longer separates stronger models from weaker models.

Analogy: Giving university students an easy primary-school exam. Almost
everyone gets 100%, so the exam is not useful for comparing their
abilities.

### Lesson 4: Evaluation should be repeatable

Teams use evaluations to compare changes in models, training methods and
configurations.

### Lesson 5: Ablation

An **ablation** is an experiment where you change one part of a system
and measure its effect.

Example:

-   Version A uses chunk size 500.
-   Version B uses chunk size 800.
-   Both versions use the same evaluation questions.

Now you can study whether changing chunk size improved the RAG
application.

### Lesson 6: Benchmark performance is not the same as real-world capability

A benchmark measures performance on the tasks and examples it contains.
A high score does not prove that a model is good at every task.

For a startup, evaluate the actual product tasks that matter to users.

------------------------------------------------------------------------

# 16. Complete startup example

Imagine you work at a startup building an AI-powered document assistant.

A customer uploads a PDF and asks:

> Summarise our company's refund policy.

Your application has these parts:

1.  **PDF parser:** Extracts text from the PDF.
2.  **Chunking:** Splits the text into smaller sections.
3.  **Embedding model:** Converts chunks into numerical representations
    that capture meaning.
4.  **Vector database:** Stores and searches those representations.
5.  **Retrieval system:** Finds relevant chunks.
6.  **Generator LLM:** Writes the summary using the question and
    retrieved information.
7.  **Evaluation system:** Checks the result.

Now you change your chunking strategy. You want to know whether the new
version is better.

A professional evaluation workflow looks like this:

1.  **Create a golden test set.** Use 40 manually reviewed customer
    questions with reference answers and relevant document chunks.
2.  **Run the old and new versions.** Give both versions the same
    questions.
3.  **Measure retrieval.** Calculate Recall@K and MRR.
4.  **Measure answer quality.** Calculate faithfulness and correctness.
5.  **Run code graders.** Check structure, required fields and fixed
    business rules.
6.  **Run LLM judges.** Check unsupported claims, completeness and
    instruction following.
7.  **Validate the judges.** Compare their decisions with human labels
    and calculate TPR and TNR.
8.  **Repeat and calculate statistics.** Run multiple generations,
    calculate averages and report confidence intervals.
9.  **Analyse failures.** Identify whether problems come from parsing,
    chunking, retrieval, prompting or generation.
10. **Choose the better version.** Compare quality, reliability, latency
    and cost before deployment.

This changes the team's statement from:

> My AI seems to work.

To:

> I have measured my AI system, identified its failures, and have
> evidence about whether the new version performs better.

That is the purpose of evaluation engineering.

------------------------------------------------------------------------

# 17. Revision sheet

  -----------------------------------------------------------------------
  Concept                 Meaning                 Real-world use
  ----------------------- ----------------------- -----------------------
  Grader                  Checks AI output        Automated testing
                          quality                 

  Schema check            Checks data structure   Structured JSON
                                                  responses

  Exact match             Checks identical values IDs, codes, extracted
                                                  fields

  Regex                   Checks text patterns    Dates, emails, IDs

  Rule-based grader       Checks business rules   Pricing and business
                                                  constraints

  Recall@K                Measures relevant       RAG search quality
                          information found in    
                          top K                   

  MRR                     Measures rank of first  Search ranking
                          relevant result         

  Faithfulness            Checks support from     RAG answers
                          supplied context        

  Correctness             Checks facts against    Answer quality
                          trusted truth           

  LLM judge               Uses an LLM to evaluate Summaries, tone,
                          another LLM             factuality

  Position bias           Prefers an answer based Pairwise judging
                          on its position         

  Length bias             Prefers longer answers  Writing evaluation

  Self-preference bias    Prefers its own model's Model comparison
                          output style            

  Human label             A human's pass/fail     Judge validation
                          decision                

  TPR                     Percentage of real      Failure detection
                          failures detected       

  TNR                     Percentage of good      Avoiding false alarms
                          answers correctly       
                          passed                  

  Overfitting             Performs well on        Judge development
                          familiar examples but   
                          poorly on unseen ones   

  Confidence interval     Shows uncertainty       Model comparisons
                          around a measured score 

  SEM                     Estimates uncertainty   Statistical reporting
                          in the sample mean      

  pass@k                  At least one of k       Coding agents
                          attempts succeeds       

  pass\^k                 All k attempts succeed  Reliability

  Evaluation runner       Automates the           Regression testing and
                          evaluation process      release checks

  Power analysis          Estimates required test Model comparisons
                          sample size             

  Ablation                Changes one system part Chunking or prompt
                          to measure its effect   experiments
  -----------------------------------------------------------------------

## The three most important lessons

1.  **Never trust an LLM judge blindly.** A judge is another model. It
    can make mistakes. Validate it against human labels.
2.  **Never optimise only for one evaluation score.** A higher score
    does not always mean a better user experience. Check real user
    feedback.
3.  **Never report one number without understanding its uncertainty.**
    Repeat evaluations and use suitable statistical methods.

## Day 7 vs Day 8

-   **Day 7:** Find and understand AI failures.
-   **Day 8:** Measure those failures and make sure the measurements are
    trustworthy.

------------------------------------------------------------------------

# 18. Self-check questions

Try answering these without looking at the notes. Then compare your
answer with the explanation.

### 1. Why should you use code-based graders before LLM judges?

**Expected understanding:** Simple rules can be checked cheaply, quickly
and consistently without another LLM call.

### 2. What is the difference between Recall@K and MRR?

**Expected understanding:** Recall@K measures how many relevant results
appear in the top K. MRR measures how high the first relevant result
appears.

### 3. What is the difference between faithfulness and correctness?

**Expected understanding:** Faithfulness checks support from supplied
context. Correctness checks truth against a trusted reference.

### 4. Why use one LLM judge per failure type?

**Expected understanding:** It makes failures easier to identify,
measure and fix.

### 5. What is position bias?

**Expected understanding:** A judge prefers an answer because of its
position rather than its quality.

### 6. What is TPR?

**Expected understanding:** The percentage of genuinely bad outputs that
the judge correctly detects.

### 7. What is TNR?

**Expected understanding:** The percentage of genuinely good outputs
that the judge correctly passes.

### 8. Why keep a held-out dataset?

**Expected understanding:** To test the judge on examples it did not see
during development and detect overfitting.

### 9. Why report a confidence interval?

**Expected understanding:** It communicates uncertainty around the
measured score instead of presenting one number as exact.

### 10. What is the difference between pass@5 and pass\^5?

**Expected understanding:** pass@5 needs at least one successful
attempt. pass\^5 requires all five attempts to succeed.

------------------------------------------------------------------------

# 19. Final lessons

Day 8 is complete when you can:

-   Build an evaluation dataset.
-   Write code-based graders.
-   Measure retrieval separately from answer quality.
-   Create an LLM judge for a specific failure type.
-   Test judge biases.
-   Compare judge decisions with human labels.
-   Calculate TPR and TNR.
-   Keep development and held-out test data separate.
-   Run repeated evaluations.
-   Report confidence intervals.
-   Explain pass@k and pass\^k.
-   Build a one-command evaluation runner.
-   Use real user feedback to check whether your evaluation reflects
    product quality.

**Recommended implementation order:**

1.  Build the 40-example evaluation dataset.
2.  Write the two code graders.
3.  Add one LLM judge for the most common failure type.
4.  Test the judge on held-out human-labelled examples.
5.  Add the metrics and statistics.
6.  Build the one-command evaluation runner.
7.  Use the report to find and fix real failures.

Start with simple, reliable checks. Add LLM judges only where meaning
needs to be evaluated. Always check whether your evaluation system is
measuring the quality that users actually care about.
