# AgentX | TalentLens AI

Synthetic competition data only. Always review evidence. No real hiring decisions.

## Start
Use Python 3.11+ and Node 22. Run python -m pip install -r requirements.txt and npm ci, then npm run build and python demo.py. Visit http://127.0.0.1:8001 or /docs. The React UI starts in Live API mode. Demo mode runs local fixtures. During development run npm run dev with the backend on 8001.

Copy .env.example to .env privately. Gemini and NVIDIA are optional. Filtered synthetic lines may be sent to configured providers. Without keys the backend uses dictionary rules. Run python check_ai.py to verify providers. Never commit .env or talent.sqlite.

## Separate Anthropic example
Install with python -m pip install anthropic and add ANTHROPIC_API_KEY to .env. Preview the two sample requests with python anthropic_batch.py. Use --submit for paid submission and --status BATCH_ID to check progress. No resumes are sent by this example. It runs independently of the screening workflow.

## Tests
Run python -m unittest test_ai test_audit and python test_flow.py. See API_CONTRACT.md for the six endpoints.
