package com.fraudwatch.backend.service;

import com.fraudwatch.backend.document.Transaction;
import com.fraudwatch.backend.dto.AmountBinStatsDto;
import com.fraudwatch.backend.dto.SegmentStatsDto;
import org.bson.Document;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.concurrent.*;

/**
 * Statistiques pour le dashboard.
 * Les agrégations sont exécutées en asynchrone avec timeout pour ne pas bloquer.
 * Résultats mis en cache en mémoire (TTL géré par un scheduler ou à la demande).
 */
@Service
public class StatisticsService {

    private static final Logger log = LoggerFactory.getLogger(StatisticsService.class);
    private static final List<String> BIN_ORDER = List.of("low", "medium", "high", "very_high");

    private final MongoTemplate mongoTemplate;

    // Cache simple en mémoire avec TTL
    private volatile List<SegmentStatsDto>   cachedSegmentStats   = null;
    private volatile List<AmountBinStatsDto> cachedAmountBinStats = null;
    private volatile long segmentCacheTime   = 0;
    private volatile long amountBinCacheTime = 0;
    private static final long CACHE_TTL_MS   = 5 * 60 * 1000; // 5 minutes

    private final ExecutorService executor = Executors.newFixedThreadPool(2);

    public StatisticsService(MongoTemplate mongoTemplate) {
        this.mongoTemplate = mongoTemplate;
    }

    public List<SegmentStatsDto> getSegmentStats() {
        // Retourner le cache si valide
        if (cachedSegmentStats != null
                && (System.currentTimeMillis() - segmentCacheTime) < CACHE_TTL_MS) {
            return cachedSegmentStats;
        }

        try {
            Future<List<SegmentStatsDto>> future = executor.submit(this::computeSegmentStats);
            List<SegmentStatsDto> result = future.get(25, TimeUnit.SECONDS);
            cachedSegmentStats = result;
            segmentCacheTime = System.currentTimeMillis();
            return result;
        } catch (TimeoutException e) {
            log.warn("Segment stats timed out — returning cached or empty");
            return cachedSegmentStats != null ? cachedSegmentStats : List.of();
        } catch (Exception e) {
            log.error("Error computing segment stats: {}", e.getMessage());
            return cachedSegmentStats != null ? cachedSegmentStats : List.of();
        }
    }

    public List<AmountBinStatsDto> getAmountBinStats() {
        if (cachedAmountBinStats != null
                && (System.currentTimeMillis() - amountBinCacheTime) < CACHE_TTL_MS) {
            return cachedAmountBinStats;
        }

        try {
            Future<List<AmountBinStatsDto>> future = executor.submit(this::computeAmountBinStats);
            List<AmountBinStatsDto> result = future.get(25, TimeUnit.SECONDS);
            cachedAmountBinStats = result;
            amountBinCacheTime = System.currentTimeMillis();
            return result;
        } catch (TimeoutException e) {
            log.warn("Amount bin stats timed out — returning cached or empty");
            return cachedAmountBinStats != null ? cachedAmountBinStats : List.of();
        } catch (Exception e) {
            log.error("Error computing amount bin stats: {}", e.getMessage());
            return cachedAmountBinStats != null ? cachedAmountBinStats : List.of();
        }
    }

    // ── Calculs MongoDB ───────────────────────────────────────────────────────

    private List<SegmentStatsDto> computeSegmentStats() {
        List<Document> pipeline = List.of(
            new Document("$group", new Document()
                .append("_id", "$segment")
                .append("total", new Document("$sum", 1))
                .append("fraud", new Document("$sum",
                    new Document("$cond", List.of(
                        new Document("$eq", List.of("$is_fraud", 1)), 1, 0))))),
            new Document("$sort", new Document("total", -1))
        );

        var collection = mongoTemplate.getDb().getCollection("transactions");
        var iterable = collection.aggregate(pipeline).allowDiskUse(true);

        List<SegmentStatsDto> stats = new ArrayList<>();
        for (Document doc : iterable) {
            String seg = doc.getString("_id");
            if (seg == null) seg = "unknown";
            long total = ((Number) doc.getOrDefault("total", 0)).longValue();
            long fraud = ((Number) doc.getOrDefault("fraud", 0)).longValue();
            stats.add(new SegmentStatsDto(seg, total, fraud));
        }
        return stats;
    }

    private List<AmountBinStatsDto> computeAmountBinStats() {
        List<Document> pipeline = List.of(
            new Document("$group", new Document()
                .append("_id", "$transaction_amount_bin")
                .append("total", new Document("$sum", 1))
                .append("fraud", new Document("$sum",
                    new Document("$cond", List.of(
                        new Document("$eq", List.of("$is_fraud", 1)), 1, 0)))))
        );

        var collection = mongoTemplate.getDb().getCollection("transactions");
        var iterable = collection.aggregate(pipeline).allowDiskUse(true);

        Map<String, AmountBinStatsDto> map = new LinkedHashMap<>();
        for (Document doc : iterable) {
            String bin = doc.getString("_id");
            if (bin == null) continue;
            long total = ((Number) doc.getOrDefault("total", 0)).longValue();
            long fraud = ((Number) doc.getOrDefault("fraud", 0)).longValue();
            map.put(bin, new AmountBinStatsDto(bin, total, fraud));
        }

        List<AmountBinStatsDto> ordered = new ArrayList<>();
        for (String bin : BIN_ORDER) {
            if (map.containsKey(bin)) ordered.add(map.get(bin));
        }
        map.forEach((k, v) -> { if (!BIN_ORDER.contains(k)) ordered.add(v); });
        return ordered;
    }
}
