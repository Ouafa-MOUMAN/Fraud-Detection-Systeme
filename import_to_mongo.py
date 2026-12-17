"""
Import d'un échantillon de credit_card_fraud.parquet vers MongoDB.

Schéma : base `fraudwatch_bigdata`, collection `transactions`, champs en snake_case
(ceux lus par le backend) + `timestamp` simulé (le dataset n'a pas de date).
L'échantillon est tiré uniformément sur tout le fichier (il est trié par segment).

Usage :
    python import_to_mongo.py                 # 100 000 lignes
    python import_to_mongo.py --limit 500000
    python import_to_mongo.py --clear         # vide la collection avant
"""
import argparse
import sys
from datetime import datetime, timedelta, timezone

import numpy as np
import pyarrow.parquet as pq
from pymongo import ASCENDING, MongoClient
from pymongo.errors import BulkWriteError, OperationFailure

MONGO_URI = "mongodb://localhost:27017/"
DB_NAME = "fraudwatch_bigdata"
COLLECTION = "transactions"
PARQUET_FILE = "credit_card_fraud.parquet"
DAYS = 30  # les timestamps simulés couvrent les 30 derniers jours


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--limit", type=int, default=100_000)
    ap.add_argument("--clear", action="store_true")
    ap.add_argument("--parquet", default=PARQUET_FILE)
    args = ap.parse_args()

    client = MongoClient(MONGO_URI, serverSelectionTimeoutMS=5000)
    try:
        client.server_info()
    except Exception as e:
        sys.exit(f"MongoDB inaccessible : {e}")
    col = client[DB_NAME][COLLECTION]
    if args.clear:
        print(f"Collection vidée ({col.delete_many({}).deleted_count} documents)")

    pf = pq.ParquetFile(args.parquet)
    n_groups = pf.metadata.num_row_groups
    n_pick = min(n_groups, 50)
    groups = np.linspace(0, n_groups - 1, n_pick).astype(int)
    per_group = -(-args.limit // n_pick)
    rng = np.random.default_rng(42)
    now = datetime.now(timezone.utc)
    print(f"{pf.metadata.num_rows:,} lignes dans le parquet, "
          f"{n_pick} row groups x {per_group} lignes")

    # Les index peuvent déjà exister sous un autre nom (créés par le backend).
    for spec, opts in [("transaction_id", {"unique": True}), ("is_fraud", {}), ("timestamp", {})]:
        try:
            col.create_index([(spec, ASCENDING)], **opts)
        except OperationFailure:
            pass

    done = 0
    for g in groups:
        df = pf.read_row_group(int(g)).to_pandas()
        df = df.sample(n=min(per_group, len(df)), random_state=int(g))
        docs = df.to_dict("records")
        for d in docs:
            d["is_fraud"] = int(d["is_fraud"])
            d["timestamp"] = now - timedelta(seconds=float(rng.uniform(0, DAYS * 86400)))
        try:
            col.insert_many(docs, ordered=False)
        except BulkWriteError:
            pass  # doublons ignorés (transaction_id déjà présent)
        done += len(docs)
        print(f"  {done:,} lignes traitées", end="\r")
        if done >= args.limit:
            break

    total = col.estimated_document_count()
    fraud = col.count_documents({"is_fraud": 1})
    print(f"\nTerminé : {total:,} documents, {fraud:,} fraudes ({fraud / total * 100:.2f} %)")
    print("segments :", {r["_id"]: r["n"] for r in col.aggregate(
        [{"$group": {"_id": "$segment", "n": {"$sum": 1}}}])})


if __name__ == "__main__":
    main()
