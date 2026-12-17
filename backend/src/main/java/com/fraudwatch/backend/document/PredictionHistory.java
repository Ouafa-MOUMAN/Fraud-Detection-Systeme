package com.fraudwatch.backend.document;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;
import org.springframework.data.mongodb.core.mapping.Field;
import org.springframework.data.mongodb.core.index.Indexed;

import java.time.Instant;
import java.util.List;
import java.util.Map;

/**
 * Historique des prédictions de fraude.
 * Collection : prediction_history
 */
@Document(collection = "prediction_history")
public class PredictionHistory {

    @Id
    private String id;

    @Indexed
    @Field("created_at")
    private Instant createdAt;

    // Résultat de la prédiction
    @Field("is_fraud")
    private int isFraud;

    @Field("fraud_probability")
    private double fraudProbability;

    @Field("threshold")
    private double threshold;

    @Field("model_loaded")
    private boolean modelLoaded;

    // Top features
    @Field("feature_importance")
    private List<Map<String, Object>> featureImportance;

    // Inputs clés (pour affichage résumé)
    @Field("transaction_amount")
    private double transactionAmount;

    @Field("transaction_amount_bin")
    private String transactionAmountBin;

    @Field("merchant_category")
    private String merchantCategory;

    @Field("merchant_risk_score")
    private String merchantRiskScore;

    @Field("ip_address_type")
    private String ipAddressType;

    @Field("geo_velocity_bin")
    private String geoVelocityBin;

    @Field("cvv_match_status")
    private String cvvMatchStatus;

    @Field("three_ds_auth_result")
    private String threeDsAuthResult;

    // Getters / Setters
    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant v) { this.createdAt = v; }

    public int getIsFraud() { return isFraud; }
    public void setIsFraud(int v) { this.isFraud = v; }

    public double getFraudProbability() { return fraudProbability; }
    public void setFraudProbability(double v) { this.fraudProbability = v; }

    public double getThreshold() { return threshold; }
    public void setThreshold(double v) { this.threshold = v; }

    public boolean isModelLoaded() { return modelLoaded; }
    public void setModelLoaded(boolean v) { this.modelLoaded = v; }

    public List<Map<String, Object>> getFeatureImportance() { return featureImportance; }
    public void setFeatureImportance(List<Map<String, Object>> v) { this.featureImportance = v; }

    public double getTransactionAmount() { return transactionAmount; }
    public void setTransactionAmount(double v) { this.transactionAmount = v; }

    public String getTransactionAmountBin() { return transactionAmountBin; }
    public void setTransactionAmountBin(String v) { this.transactionAmountBin = v; }

    public String getMerchantCategory() { return merchantCategory; }
    public void setMerchantCategory(String v) { this.merchantCategory = v; }

    public String getMerchantRiskScore() { return merchantRiskScore; }
    public void setMerchantRiskScore(String v) { this.merchantRiskScore = v; }

    public String getIpAddressType() { return ipAddressType; }
    public void setIpAddressType(String v) { this.ipAddressType = v; }

    public String getGeoVelocityBin() { return geoVelocityBin; }
    public void setGeoVelocityBin(String v) { this.geoVelocityBin = v; }

    public String getCvvMatchStatus() { return cvvMatchStatus; }
    public void setCvvMatchStatus(String v) { this.cvvMatchStatus = v; }

    public String getThreeDsAuthResult() { return threeDsAuthResult; }
    public void setThreeDsAuthResult(String v) { this.threeDsAuthResult = v; }
}
