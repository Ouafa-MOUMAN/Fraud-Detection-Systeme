import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box, Card, CardContent, CardHeader, Grid,
  Typography, Chip, Button, Divider,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { getTransactionById } from '../api/transactionApi';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorAlert from '../components/common/ErrorAlert';
import { formatAmount } from '../utils/formatters';
import type { TransactionDetail as TxDetail } from '../types/transaction';
import type { ApiError } from '../types/api';

const SectionTitle: React.FC<{ children: string }> = ({ children }) => (
  <Typography variant="h6" sx={{ fontWeight: 600 }}>{children}</Typography>
);

const DetailRow: React.FC<{ label: string; value: string | number | null | undefined }> = ({ label, value }) => (
  <Box sx={{ display: 'flex', justifyContent: 'space-between', py: 0.75 }}>
    <Typography variant="body2" color="text.secondary">{label}</Typography>
    <Typography variant="body2" sx={{ fontWeight: 500 }}>
      {value !== null && value !== undefined ? String(value) : '—'}
    </Typography>
  </Box>
);

const TransactionDetail: React.FC = () => {
  const { transactionId } = useParams<{ transactionId: string }>();
  const navigate = useNavigate();
  const [tx, setTx] = useState<TxDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);

  useEffect(() => {
    if (!transactionId) return;
    setLoading(true);
    setError(null);
    getTransactionById(transactionId)
      .then(setTx)
      .catch((err: ApiError) => setError(err))
      .finally(() => setLoading(false));
  }, [transactionId]);

  if (loading) return <LoadingSpinner minHeight="60vh" />;
  if (error) return <ErrorAlert error={error} onRetry={() => navigate('/transactions')} />;
  if (!tx) return null;

  const formatTs = (ts: string | undefined) =>
    ts ? new Date(ts).toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'medium' }) : '—';

  return (
    <Box>
      <Button startIcon={<ArrowBackIcon />} onClick={() => navigate('/transactions')}
        sx={{ mb: 3 }} variant="outlined">
        Retour aux transactions
      </Button>

      <Grid container spacing={3}>
        {/* Infos générales */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Card elevation={0} sx={{ border: '1px solid #E5E7EB', borderRadius: 2 }}>
            <CardHeader
              title={<SectionTitle>Informations générales</SectionTitle>}
              action={
                tx.isFraud === null ? (
                  <Chip label="Label inconnu" size="small" sx={{ backgroundColor: '#E5E7EB' }} />
                ) : tx.isFraud === 1 ? (
                  <Chip label="Fraude confirmée" size="small" color="error" />
                ) : (
                  <Chip label="Transaction légitime" size="small" color="success" />
                )
              }
            />
            <CardContent>
              <DetailRow label="ID Transaction" value={tx.transactionId} />
              <Divider />
              <DetailRow label="Montant" value={formatAmount(tx.transactionAmt)} />
              <Divider />
              <DetailRow label="Tranche montant" value={tx.transactionAmountBin} />
              <Divider />
              <DetailRow label="Déviation (σ)" value={tx.avgAmountDeviationSigma} />
              <Divider />
              <DetailRow label="Date / Heure" value={formatTs(tx.timestamp)} />
              <Divider />
              <DetailRow label="isFraud" value={tx.isFraud !== null ? String(tx.isFraud) : null} />
            </CardContent>
          </Card>
        </Grid>

        {/* Infos client */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Card elevation={0} sx={{ border: '1px solid #E5E7EB', borderRadius: 2 }}>
            <CardHeader title={<SectionTitle>Informations client</SectionTitle>} />
            <CardContent>
              <DetailRow label="ID Client" value={tx.customerId} />
              <Divider />
              <DetailRow label="Segment" value={tx.segment} />
              <Divider />
              <DetailRow label="Type client" value={tx.customerType} />
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};

export default TransactionDetail;
