"""
Charge le fichier transactions.jsonl.gz (export de la collection `transactions`)
dans MongoDB : base `fraudwatch_bigdata`, collection `transactions`.

Prérequis : pip install pymongo

Usage :
    python scripts/import_transactions.py transactions.jsonl.gz
    python scripts/import_transactions.py transactions.jsonl.gz --limit 500000   # test rapide
    python scripts/import_transactions.py transactions.jsonl.gz --uri mongodb://localhost:27017/

Les index sont créés par le backend au démarrage ; ce script n'en crée pas.
Relancer le backend après l'import (il mémorise l'état « base vide » au démarrage).
"""
import argparse
import gzip
import json
import sys
import time
from datetime import datetime, timezone

from pymongo import MongoClient
from pymongo.errors import BulkWriteError

BATCH = 10_000


def parse_doc(line: str) -> dict:
    doc = json.loads(line)
    doc["_id"] = doc["transaction_id"]
    ts = doc.get("timestamp")
    if isinstance(ts, str):
        doc["timestamp"] = datetime.strptime(ts, "%Y-%m-%dT%H:%M:%S.%fZ").replace(tzinfo=timezone.utc)
    return doc


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("file")
    ap.add_argument("--uri", default="mongodb://localhost:27017/")
    ap.add_argument("--db", default="fraudwatch_bigdata")
    ap.add_argument("--limit", type=int, default=0, help="0 = tout importer")
    args = ap.parse_args()

    client = MongoClient(args.uri, serverSelectionTimeoutMS=5000)
    try:
        client.server_info()
    except Exception as exc:
        sys.exit(f"MongoDB inaccessible : {exc}")
    col = client[args.db]["transactions"]

    done, t0, batch = 0, time.time(), []
    with gzip.open(args.file, "rt", encoding="utf-8") as f:
        for line in f:
            batch.append(parse_doc(line))
            done += 1
            if len(batch) >= BATCH or (args.limit and done >= args.limit):
                try:
                    col.insert_many(batch, ordered=False)
                except BulkWriteError:
                    pass  # doublons ignorés (relance après interruption)
                batch = []
                print(f"  {done:,} documents ({done / (time.time() - t0):,.0f}/s)", end="\r", flush=True)
            if args.limit and done >= args.limit:
                break
    if batch:
        try:
            col.insert_many(batch, ordered=False)
        except BulkWriteError:
            pass

    print(f"\nTerminé : {col.estimated_document_count():,} documents dans {args.db}.transactions")


if __name__ == "__main__":
    main()
