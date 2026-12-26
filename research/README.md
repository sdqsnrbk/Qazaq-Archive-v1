# Qazaq Archive research desk

Use the same repository. Move only the research folder beside data. Leave starter.json outside the project. Python 3.10+ uses only the standard library. Run commands in the VS Code terminal from the project root.

    Qazaq-Archive-v1/
      research/
        agent.py
        README.md
      data/
        categories.json
        records/          category subfolders, approved JSON only
        index.json        rebuilt automatically on approval
      scripts/
        build_index.py

## First run on macOS

    cd ~/Desktop/Qazaq-Archive-v1
    python3 research/agent.py repair

This backs up records with case-only category mismatches, fixes them and rebuilds the index. Check the diff in VS Code. It leaves IDs and filenames alone.

Try the included draft without a login. Adjust the path if you unzipped elsewhere. You can drag the file into Terminal after typing the import command and a space.

    python3 research/agent.py import ~/Downloads/Qazaq-Research/starter.json
    python3 research/agent.py review

## Automated research with ChatGPT

If you already have Codex CLI, skip installation. Otherwise use Homebrew or the official installer at https://github.com/openai/codex. Sign in with ChatGPT. Do not use API keys. Keep paid credit purchases and automatic top-ups off. The program cannot see your credit balance or distinguish paid credits from included usage. Start with one small batch.

    brew install --cask codex
    codex login
    codex login status
    python3 research/agent.py run army 2024 --limit 2
    python3 research/agent.py review

Other examples (each year uses a separate Codex request):

    python3 research/agent.py run army 2000 --through 2002
    python3 research/agent.py run qantar-2022
    python3 research/agent.py run janaozen-2011 --focus "court cases and appeals"
    python3 research/agent.py google army 2005

The last command prints Google links in three languages. Automated runs use Codex live web search, which does not expose a Google-only selector. No Bing integration, paid search API or background scheduler. For strictly Google-only discovery, open the Google links yourself and provide the sources in chat.

The year is the incident year. Later reporting is included in the search. Default batch size is three per year, maximum ten. A run is a sample, not exhaustive coverage. Repeat with a region, unit or source in --focus. If interrupted, restart at the year printed last. Previously imported drafts stay on disk.

## Without Codex CLI

    python3 research/agent.py prompt army 2024 | pbcopy

Paste into a ChatGPT conversation with web search. Ask for the JSON array as a downloadable file named batch.json. Save outside the repository.

    python3 research/agent.py import ~/Downloads/batch.json
    python3 research/agent.py review

The prompt sends existing and pending names in that category to ChatGPT for deduplication. Use only public information. Never paste tokens or confidential records. Imports require a list of objects with record and evidence fields like starter.json.

## Review and maintain

1. Open both articles. Check that they are independent, confirm full name, date, location and later court decisions, and compare alternate spellings against existing records. Two hosts alone do not prove independence. Verify all media and permission to display it. Never assume a government crime based on a death or an allegation.
2. Edit the pending JSON in VS Code if needed. Keep the ID and filename identical. Rerun review after edits. The report is a local snapshot. Choose the approve or reject command shown under the draft.
3. Approval writes a new record and runs your existing indexer. Review the changes in VS Code, then commit and push the approved record and data/index.json together. Nothing pushes automatically. Reject moves a draft to the local rejected folder. To reconsider, move it back to pending.
4. Local drafts, review notes, rejected cases and repair backups live in ~/.qazaq-archive/Qazaq-Archive-v1/ outside the website. Keep that folder private. Only one process should edit the queue at a time. Use the existing admin builder to update published records. The agent skips matching IDs and normalized names on the same date, including rejected drafts. It cannot reliably merge aliases or transliterations.
5. If login fails, check codex login status. If limits are reached, wait for reset. If a source or response fails validation, correct it before importing. No automatic paid fallback. Edit TOPICS in agent.py to adjust the search terms.
