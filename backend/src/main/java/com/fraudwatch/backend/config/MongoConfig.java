package com.fraudwatch.backend.config;

import com.fraudwatch.backend.document.Transaction;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.event.EventListener;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.index.CompoundIndexDefinition;
import org.springframework.data.mongodb.core.index.Index;
import org.bson.Document;

@Configuration
public class MongoConfig {

    private static final Logger log = LoggerFactory.getLogger(MongoConfig.class);

    private final MongoTemplate mongoTemplate;

    public MongoConfig(MongoTemplate mongoTemplate) {
        this.mongoTemplate = mongoTemplate;
    }

    @EventListener(ApplicationReadyEvent.class)
    public void ensureIndexes() {
        try {
            var indexOps = mongoTemplate.indexOps(Transaction.class);

            // Index unique sur transaction_id
            safeEnsure(indexOps, new Index()
                .on("transaction_id", Sort.Direction.ASC)
                .unique().named("idx_transaction_id_unique"));

            // Index sur is_fraud (requêtes de comptage)
            safeEnsure(indexOps, new Index()
                .on("is_fraud", Sort.Direction.ASC)
                .named("idx_is_fraud"));

            // Index sur transaction_amount
            safeEnsure(indexOps, new Index()
                .on("transaction_amount", Sort.Direction.ASC)
                .named("idx_transaction_amount"));

            // Index sur timestamp
            safeEnsure(indexOps, new Index()
                .on("timestamp", Sort.Direction.DESC)
                .named("idx_timestamp"));

            // Index composé pour les stats par segment
            safeEnsureCompound(indexOps,
                new Document("segment", 1).append("is_fraud", 1),
                "idx_segment_fraud");

            // Index composé pour les stats par tranche montant
            safeEnsureCompound(indexOps,
                new Document("transaction_amount_bin", 1).append("is_fraud", 1),
                "idx_amount_bin_fraud");

            log.info("MongoDB indexes ensured on transactions collection (fraudwatch_bigdata)");
        } catch (Exception e) {
            log.warn("Could not ensure MongoDB indexes: {}", e.getMessage());
        }
    }

    private void safeEnsure(org.springframework.data.mongodb.core.index.IndexOperations ops,
                             Index index) {
        try {
            ops.ensureIndex(index);
        } catch (Exception e) {
            log.debug("Index skipped (may already exist): {}", e.getMessage());
        }
    }

    private void safeEnsureCompound(org.springframework.data.mongodb.core.index.IndexOperations ops,
                                    Document keys, String name) {
        try {
            ops.ensureIndex(new CompoundIndexDefinition(keys).named(name));
        } catch (Exception e) {
            log.debug("Compound index '{}' skipped: {}", name, e.getMessage());
        }
    }
}
