package com.fraudwatch.backend.service;

import com.fraudwatch.backend.document.Transaction;
import com.fraudwatch.backend.dto.MonitoringStatusDto;
import org.bson.Document;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.stereotype.Service;

import java.time.Instant;

@Service
public class MonitoringService {

    private static final Logger log = LoggerFactory.getLogger(MonitoringService.class);

    private final MongoTemplate mongoTemplate;
    private final TransactionService transactionService;
    private final Instant startTime;

    public MonitoringService(MongoTemplate mongoTemplate, TransactionService transactionService) {
        this.mongoTemplate = mongoTemplate;
        this.transactionService = transactionService;
        this.startTime = Instant.now();
    }

    public MonitoringStatusDto getStatus() {
        long start = System.currentTimeMillis();
        MonitoringStatusDto dto = new MonitoringStatusDto();

        boolean connected = false;
        long documentCount = 0L;

        try {
            // Ping rapide
            mongoTemplate.executeCommand(new Document("ping", 1));
            connected = true;

            // estimatedCount est O(1) — très rapide
            documentCount = mongoTemplate.estimatedCount(Transaction.class);

        } catch (Exception e) {
            log.warn("MongoDB status check failed: {}", e.getMessage());
        }

        long responseTimeMs = System.currentTimeMillis() - start;

        dto.setDbConnected(connected);
        dto.setDocumentCount(documentCount);
        dto.setLastImportDate(null); // agrégation coûteuse sur 10M docs — désactivée
        dto.setLastRefresh(Instant.now());
        dto.setResponseTimeMs(responseTimeMs);
        dto.setDemoMode(transactionService.isDemoMode());

        return dto;
    }
}
