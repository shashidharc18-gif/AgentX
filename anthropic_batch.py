"""Optional Anthropic batch example. Never invoked by the FastAPI server."""
import argparse
from pathlib import Path
from dotenv import load_dotenv

def requests():
    return [
        {"custom_id": ident, "params": {"model": model, "max_tokens": 1024,
         "messages": [{"role": "user", "content": text}]}}
        for ident, model, text in [
            ("my-first-request", "claude-haiku-5-5", "Hello, world"),
            ("my-second-request", "claude-opus-5-5", "Hi again, friend"),
        ]
    ]

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--submit", action="store_true")
    parser.add_argument("--status", metavar="BATCH_ID")
    args = parser.parse_args()
    if not (args.submit or args.status):
        print(requests())
        raise SystemExit("Preview only. Use --submit to send a paid batch.")
    load_dotenv(Path(__file__).with_name(".env"))
    import os
    if not os.getenv("ANTHROPIC_API_KEY"):
        raise SystemExit("Set ANTHROPIC_API_KEY in .env first.")
    from anthropic import Anthropic
    batches = Anthropic().messages.batches
    result = batches.retrieve(args.status) if args.status else batches.create(requests=requests())
    print(result.id, result.processing_status)
