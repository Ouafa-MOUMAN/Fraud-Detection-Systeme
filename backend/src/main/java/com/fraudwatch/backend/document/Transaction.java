package com.fraudwatch.backend.document;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;
import org.springframework.data.mongodb.core.mapping.Field;

import java.time.Instant;

/**
 * Correspond à la collection "transactions" de la base fraudwatch_bigdata.
 * Schéma réel : snake_case, champs issus du dataset credit_card_fraud.
 */
@Document(collection = "transactions")
public class Transaction {

    @Id
    private String id;

    @Indexed(unique = true)
    @Field("transaction_id")
    private String transactionId;

    @Field("customer_id")
    private String customerId;

    @Field("segment")
    private String segment;

    @Field("customer_type")
    private String customerType;

    @Field("is_fraud")
    private Integer isFraud;

    @Field("transaction_amount")
    private Double transactionAmount;

    @Field("transaction_amount_bin")
    private String transactionAmountBin;

    @Field("avg_amount_deviation_sigma")
    private Double avgAmountDeviationSigma;

    @Field("timestamp")
    private Instant timestamp;

    // ── Getters / Setters ─────────────────────────────────────────────────────

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getTransactionId() { return transactionId; }
    public void setTransactionId(String transactionId) { this.transactionId = transactionId; }

    public String getCustomerId() { return customerId; }
    public void setCustomerId(String customerId) { this.customerId = customerId; }

    public String getSegment() { return segment; }
    public void setSegment(String segment) { this.segment = segment; }

    public String getCustomerType() { return customerType; }
    public void setCustomerType(String customerType) { this.customerType = customerType; }

    public Integer getIsFraud() { return isFraud; }
    public void setIsFraud(Integer isFraud) { this.isFraud = isFraud; }

    public Double getTransactionAmount() { return transactionAmount; }
    public void setTransactionAmount(Double transactionAmount) { this.transactionAmount = transactionAmount; }

    public String getTransactionAmountBin() { return transactionAmountBin; }
    public void setTransactionAmountBin(String transactionAmountBin) { this.transactionAmountBin = transactionAmountBin; }

    public Double getAvgAmountDeviationSigma() { return avgAmountDeviationSigma; }
    public void setAvgAmountDeviationSigma(Double avgAmountDeviationSigma) { this.avgAmountDeviationSigma = avgAmountDeviationSigma; }

    public Instant getTimestamp() { return timestamp; }
    public void setTimestamp(Instant timestamp) { this.timestamp = timestamp; }

    // ── Compatibilité avec l'ancien code (alias) ──────────────────────────────

    /** Alias pour la compatibilité avec TransactionMapper / DemoDataGenerator */
    public Double getTransactionAmt() { return transactionAmount; }
    public void setTransactionAmt(Double v) { this.transactionAmount = v; }

    public Long getTransactionDT() {
        return timestamp != null ? timestamp.getEpochSecond() : null;
    }

    public String getProductCD() { return transactionAmountBin; }
    public String getCard4() { return customerType; }
    public String getCard6() { return segment; }
    public String getPEmaildomain() { return null; }
    public String getREmaildomain() { return null; }
    public Instant getImportedAt() { return timestamp; }
    public void setImportedAt(Instant v) { this.timestamp = v; }
}
