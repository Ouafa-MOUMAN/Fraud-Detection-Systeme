package com.fraudwatch.backend.repository;

import com.fraudwatch.backend.document.PredictionHistory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface PredictionHistoryRepository extends MongoRepository<PredictionHistory, String> {
    Page<PredictionHistory> findAllByOrderByCreatedAtDesc(Pageable pageable);
    long countByIsFraud(int isFraud);
}
