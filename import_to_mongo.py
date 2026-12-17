"""
Script d'import des données credit_card_fraud.parquet vers MongoDB.
Importe un échantillon stratifié (fraude + légitime équilibrés).

Usage:
    python import_to_mongo.py
    python import_to_mongo.py --limit 100000
    python import_to_mongo.py --full   (importe tout — très long)
"""

import argparse
import sys
from datetime import datetime, timezone

import pandas as pd
from pymongo import MongoClient, UpdateOne
from pymongo.errors import BulkWriteError

# ── Config ────────────────────────────────────────────────────────────────────
MONGO_URI    = "mongodb://localhost:27017/"
DB_NAME      = "fraudwatch"
COLLECTION   = "transactions"
PARQUET_FILE = "credit_card_fraud.parquet"
DEFAULT_LIMIT = 50_000   # nb de documents à importer par défaut

# ── Mapping colonnes parquet → document MongoDB ────────────────────────────────
def row_to_doc(row, idx: int) -> dict:
    """Convertit une ligne du DataFrame en document MongoDB."""
    return {
        "transactionId":    idx,
        "transactionAmt":   float(row["transaction_amount"]),
        "transactionDT":    int(row.get("time_of_transaction", 0) * 3600),
        "isFraud":          int(row["is_fraud"]),
        "productCD":        str(row.get("merchant_category", "")),
        "card4":            str(row.get("network_carrier_type", "")),
        "card6":            str(row.get("card_present_cnp", "")),
        "pEmaildomain":     str(row.get("ip_address_type", "")),
        # Champs ML enrichis
        "mlFeatures": {
            "transaction_amount_bin":            str(row.get("transaction_amount_bin", "")),
            "avg_amount_deviation_sigma":        float(row.get("avg_amount_deviation_sigma", 0)),
            "merchant_category":                 str(row.get("merchant_category", "")),
            "merchant_risk_score":               str(row.get("merchant_risk_score", "")),
            "merchant_category_vs_history":      str(row.get("merchant_category_vs_history", "")),
            "geo_velocity_kmh":                  float(row.get("geo_velocity_kmh", 0)),
            "geo_velocity_bin":                  str(row.get("geo_velocity_bin", "")),
            "geo_distance_km":                   float(row.get("geo_distance_km", 0)),
            "geo_distance_bin":                  str(row.get("geo_distance_bin", "")),
            "merchant_location":                 str(row.get("merchant_location", "")),
            "country_consistency":               float(row.get("country_consistency", 1.0)),
            "ip_address_type":                   str(row.get("ip_address_type", "")),
            "device_fingerprint_match":          int(row.get("device_fingerprint_match", 1)),
            "session_duration_sec":              float(row.get("session_duration_sec", 0)),
            "session_duration_bin":              float(row.get("session_duration_bin", 0)),
            "network_carrier_type":              str(row.get("network_carrier_type", "")),
            "cards_on_device_30d":               int(row.get("cards_on_device_30d", 1)),
            "cvv_match_status":                  str(row.get("cvv_match_status", "")),
            "three_ds_auth_result":              str(row.get("three_ds_auth_result", "")),
            "tokenization_used":                 int(row.get("tokenization_used", 0)),
            "failed_attempts_before_success":    int(row.get("failed_attempts_before_success", 0)),
            "transaction_velocity_1h":           int(row.get("transaction_velocity_1h", 1)),
            "time_of_transaction":               float(row.get("time_of_transaction", 12)),
            "account_credential_change_recency": float(row.get("account_credential_change_recency", 365)),
            "card_present_cnp":                  str(row.get("card_present_cnp", "")),
            "order_shipping_speed":              str(row.get("order_shipping_speed", "")),
            "account_age_days":                  int(row.get("account_age_days", 365)),
            "chargeback_history_count":          int(row.get("chargeback_history_count", 0)),
            "customer_id":                       str(row.get("customer_id", "")),
            "customer_type":                     str(row.get("customer_type", "")),
            "segment":                           str(row.get("segment", "")),
        },
        "importedAt": datetime.now(timezone.utc),
    }


def main():
    parser = argparse.ArgumentParser(description="Import parquet → MongoDB")
    parser.add_argument("--limit", type=int, default=DEFAULT_LIMIT,
                        help=f"Nombre de documents à importer (défaut: {DEFAULT_LIMIT})")
    parser.add_argument("--full", action="store_true",
                        help="Importer tout le dataset (15M lignes, très long)")
    parser.add_argument("--clear", action="store_true",
                        help="Vider la collection avant import")
    args = parser.parse_args()

    # ── Connexion MongoDB ──────────────────────────────────────────────────────
    print(f"📡 Connexion à MongoDB ({MONGO_URI})...")
    client = MongoClient(MONGO_URI, serverSelectionTimeoutMS=5000)
    try:
        client.server_info()
    except Exception as e:
        print(f"❌ MongoDB inaccessible : {e}")
        sys.exit(1)

    db = client[DB_NAME]
    col = db[COLLECTION]
    print(f"✅ Connecté à {DB_NAME}.{COLLECTION}")

    if args.clear:
        deleted = col.delete_many({})
        print(f"🗑️  Collection vidée ({deleted.deleted_count} documents supprimés)")

    existing = col.count_documents({})
    print(f"📊 Documents existants : {existing}")

    # ── Lecture du parquet ─────────────────────────────────────────────────────
    print(f"\n📂 Lecture de {PARQUET_FILE}...")

    if not args.full:
        limit = args.limit
        n_fraud = int(limit * 0.2)
        n_legit = limit - n_fraud

        # Lire uniquement les colonnes nécessaires + filtrer directement
        print(f"   Lecture optimisée (échantillon {limit:,} lignes)...")
        df_fraud = pd.read_parquet(PARQUET_FILE, filters=[("is_fraud", "==", 1)]).head(n_fraud * 3).sample(
            n=min(n_fraud, n_fraud * 3), random_state=42
        ).head(n_fraud)
        df_legit = pd.read_parquet(PARQUET_FILE, filters=[("is_fraud", "==", 0)]).head(n_legit * 2).sample(
            n=min(n_legit, n_legit * 2), random_state=42
        ).head(n_legit)

        sample = pd.concat([df_fraud, df_legit]).sample(frac=1, random_state=42).reset_index(drop=True)
        print(f"   Total lignes : {len(df_fraud) + len(df_legit):,}")
        fraud_total = len(df_fraud)
        print(f"\n📋 Échantillon stratifié : {len(sample):,} lignes "
              f"({fraud_total:,} fraudes + {len(df_legit):,} légitimes)")
    else:
        df = pd.read_parquet(PARQUET_FILE)
        sample = df
        print(f"   Total lignes : {len(sample):,}")
        print(f"\n⚠️  Import COMPLET : {len(sample):,} lignes — cela peut prendre plusieurs minutes")

    # ── Import par batch ───────────────────────────────────────────────────────
    BATCH = 5000
    total  = len(sample)
    done   = 0
    errors = 0

    print(f"\n🚀 Import en cours (batch={BATCH})...")

    for start in range(0, total, BATCH):
        batch_df  = sample.iloc[start:start + BATCH]
        ops = []
        for i, (_, row) in enumerate(batch_df.iterrows()):
            doc = row_to_doc(row, start + i + 1)
            ops.append(UpdateOne(
                {"transactionId": doc["transactionId"]},
                {"$setOnInsert": doc},
                upsert=True,
            ))

        try:
            result = col.bulk_write(ops, ordered=False)
            done += result.upserted_count + result.matched_count
        except BulkWriteError as bwe:
            errors += len(bwe.details.get("writeErrors", []))
            done   += bwe.details.get("nUpserted", 0)

        pct = min(100, int((start + BATCH) / total * 100))
        print(f"   {pct:3d}% — {min(start+BATCH, total):,}/{total:,}", end="\r")

    print(f"\n\n✅ Import terminé !")
    print(f"   Documents importés  : {col.count_documents({}):,}")
    print(f"   Fraudes             : {col.count_documents({'isFraud': 1}):,}")
    print(f"   Légitimes           : {col.count_documents({'isFraud': 0}):,}")
    if errors:
        print(f"   ⚠️  Erreurs ignorées  : {errors}")

    client.close()


if __name__ == "__main__":
    main()
