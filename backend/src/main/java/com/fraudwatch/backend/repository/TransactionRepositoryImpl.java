package com.fraudwatch.backend.repository;

import com.fraudwatch.backend.document.Transaction;
import com.fraudwatch.backend.dto.TransactionFilterDto;
import com.fraudwatch.backend.exception.InvalidFilterException;
import org.springframework.data.domain.*;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;

import java.util.ArrayList;
import java.util.List;
import java.util.Set;

public class TransactionRepositoryImpl implements TransactionRepositoryCustom {

    // Noms réels des champs dans MongoDB (snake_case)
    private static final Set<String> ALLOWED_SORT_FIELDS =
            Set.of("timestamp", "transaction_amount", "transaction_id", "is_fraud");

    private final MongoTemplate mongoTemplate;

    public TransactionRepositoryImpl(MongoTemplate mongoTemplate) {
        this.mongoTemplate = mongoTemplate;
    }

    @Override
    public Page<Transaction> findWithFilters(TransactionFilterDto filter, Pageable pageable) {
        Query query = buildQuery(filter);

        // Utilise estimatedCount si aucun filtre actif (beaucoup plus rapide sur gros volumes)
        long total;
        boolean hasFilters = filter.getMinAmt() != null || filter.getMaxAmt() != null
                || filter.getIsFraud() != null
                || (filter.getTransactionId() != null && !filter.getTransactionId().isBlank());

        if (hasFilters) {
            total = mongoTemplate.count(buildQuery(filter), Transaction.class);
        } else {
            total = mongoTemplate.estimatedCount(Transaction.class);
        }

        Sort sort = buildSort(filter);
        query.with(PageRequest.of(pageable.getPageNumber(), pageable.getPageSize(), sort));

        List<Transaction> results = mongoTemplate.find(query, Transaction.class);
        return new PageImpl<>(results, pageable, total);
    }

    @Override
    public List<Transaction> findForExport(TransactionFilterDto filter) {
        Query query = buildQuery(filter);
        query.limit(10000);
        query.with(buildSort(filter));
        return mongoTemplate.find(query, Transaction.class);
    }

    private Query buildQuery(TransactionFilterDto filter) {
        List<Criteria> criteriaList = new ArrayList<>();

        if (filter.getMinAmt() != null) {
            criteriaList.add(Criteria.where("transaction_amount").gte(filter.getMinAmt()));
        }
        if (filter.getMaxAmt() != null) {
            criteriaList.add(Criteria.where("transaction_amount").lte(filter.getMaxAmt()));
        }
        if (filter.getIsFraud() != null) {
            criteriaList.add(Criteria.where("is_fraud").is(filter.getIsFraud()));
        }
        if (filter.getTransactionId() != null && !filter.getTransactionId().isBlank()) {
            // transaction_id est une String dans ce dataset (ex: "TXN_0_0000001")
            criteriaList.add(Criteria.where("transaction_id").is(filter.getTransactionId().trim()));
        }

        Query query = new Query();
        if (!criteriaList.isEmpty()) {
            query.addCriteria(new Criteria().andOperator(criteriaList.toArray(new Criteria[0])));
        }
        return query;
    }

    private Sort buildSort(TransactionFilterDto filter) {
        // Mapper les noms de tri frontend → noms réels MongoDB
        String sortBy = mapSortField(filter.getSortBy());
        Sort.Direction direction = "ASC".equalsIgnoreCase(filter.getSortDir())
                ? Sort.Direction.ASC
                : Sort.Direction.DESC;
        return Sort.by(direction, sortBy);
    }

    private String mapSortField(String frontendField) {
        if (frontendField == null) return "timestamp";
        return switch (frontendField) {
            case "transactionDT"  -> "timestamp";
            case "transactionAmt" -> "transaction_amount";
            case "transactionId"  -> "transaction_id";
            case "isFraud"        -> "is_fraud";
            default               -> "timestamp";
        };
    }
}
