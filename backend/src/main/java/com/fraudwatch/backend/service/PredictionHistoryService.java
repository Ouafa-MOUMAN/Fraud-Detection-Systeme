package com.fraudwatch.backend.service;

import com.fraudwatch.backend.document.PredictionHistory;
import com.fraudwatch.backend.dto.FraudPredictionRequestDto;
import com.fraudwatch.backend.dto.FraudPredictionResponseDto;
import com.fraudwatch.backend.dto.PagedResponseDto;
import com.fraudwatch.backend.dto.PredictionHistoryDto;
import com.fraudwatch.backend.repository.PredictionHistoryRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class PredictionHistoryService {

    private final PredictionHistoryRepository repository;

    public PredictionHistoryService(PredictionHistoryRepository repository) {
        this.repository = repository;
    }

    /**
     * Sauvegarde une prédiction dans l'historique.
     */
    public PredictionHistory save(FraudPredictionRequestDto req, FraudPredictionResponseDto res) {
        PredictionHistory h = new PredictionHistory();
        h.setCreatedAt(Instant.now());
        h.setIsFraud(res.getIsFraud());
        h.setFraudProbability(res.getFraudProbability());
        h.setThreshold(res.getThreshold());
        h.setModelLoaded(res.isModelLoaded());
        h.setFeatureImportance(res.getFeatureImportance());

        // Inputs résumés
        h.setTransactionAmount(req.getTransactionAmount());
        h.setTransactionAmountBin(req.getTransactionAmountBin());
        h.setMerchantCategory(req.getMerchantCategory());
        h.setMerchantRiskScore(req.getMerchantRiskScore());
        h.setIpAddressType(req.getIpAddressType());
        h.setGeoVelocityBin(req.getGeoVelocityBin());
        h.setCvvMatchStatus(req.getCvvMatchStatus());
        h.setThreeDsAuthResult(req.getThreeDsAuthResult());

        return repository.save(h);
    }

    /**
     * Retourne l'historique paginé, du plus récent au plus ancien.
     */
    public PagedResponseDto<PredictionHistoryDto> getHistory(int page, int size) {
        Page<PredictionHistory> p = repository.findAllByOrderByCreatedAtDesc(
                PageRequest.of(page, Math.min(size, 100)));
        List<PredictionHistoryDto> content = p.getContent().stream()
                .map(this::toDto)
                .collect(Collectors.toList());
        return new PagedResponseDto<>(content, p.getNumber(), p.getSize(),
                p.getTotalElements(), p.getTotalPages(), false);
    }

    /**
     * Statistiques rapides sur l'historique.
     */
    public Map<String, Object> getStats() {
        long total     = repository.count();
        long frauds    = repository.countByIsFraud(1);
        long legitimes = repository.countByIsFraud(0);
        return Map.of(
                "total", total,
                "frauds", frauds,
                "legitimes", legitimes,
                "fraudRate", total > 0 ? Math.round((double) frauds / total * 10000.0) / 100.0 : 0.0
        );
    }

    /**
     * Supprime tout l'historique.
     */
    public void clearHistory() {
        repository.deleteAll();
    }

    private PredictionHistoryDto toDto(PredictionHistory h) {
        PredictionHistoryDto dto = new PredictionHistoryDto();
        dto.setId(h.getId());
        dto.setCreatedAt(h.getCreatedAt());
        dto.setIsFraud(h.getIsFraud());
        dto.setFraudProbability(h.getFraudProbability());
        dto.setThreshold(h.getThreshold());
        dto.setModelLoaded(h.isModelLoaded());
        dto.setFeatureImportance(h.getFeatureImportance());
        dto.setTransactionAmount(h.getTransactionAmount());
        dto.setTransactionAmountBin(h.getTransactionAmountBin());
        dto.setMerchantCategory(h.getMerchantCategory());
        dto.setMerchantRiskScore(h.getMerchantRiskScore());
        dto.setIpAddressType(h.getIpAddressType());
        dto.setGeoVelocityBin(h.getGeoVelocityBin());
        dto.setCvvMatchStatus(h.getCvvMatchStatus());
        dto.setThreeDsAuthResult(h.getThreeDsAuthResult());
        return dto;
    }
}
