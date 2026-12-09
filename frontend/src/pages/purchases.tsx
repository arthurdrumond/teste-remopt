import { useEffect, useState } from 'react';
import {
  Container,
  Typography,
  Paper,
  Box,
  Stack,
  Chip,
  Divider,
  Skeleton,
  Avatar,
  Alert,
} from '@mui/material';
import ReceiptLongRoundedIcon from '@mui/icons-material/ReceiptLongRounded';
import CalendarTodayRoundedIcon from '@mui/icons-material/CalendarTodayRounded';
import type { Purchase } from '../lib/types';
import { ApiError, fetchPurchases } from '../lib/api';
import { formatCents } from '../lib/money';
import { primarySoft } from '../theme';

export default function PurchasesPage() {
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchPurchases()
      .then(setPurchases)
      .catch((err) => {
        setError(err instanceof ApiError ? err.message : 'Não foi possível carregar o histórico.');
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <Container sx={{ py: { xs: 3, md: 5 } }}>
      <Stack direction="row" alignItems="center" spacing={1.5} sx={{ mb: 4 }}>
        <ReceiptLongRoundedIcon color="primary" sx={{ fontSize: 32 }} />
        <Typography variant="h4">Histórico de compras</Typography>
      </Stack>

      {loading ? (
        <Stack spacing={2}>
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} variant="rounded" height={140} />
          ))}
        </Stack>
      ) : error ? (
        <Alert severity="error">{error}</Alert>
      ) : purchases.length === 0 ? (
        <Box sx={{ textAlign: 'center', py: 10, color: 'text.secondary' }}>
          <ReceiptLongRoundedIcon sx={{ fontSize: 56, opacity: 0.3, mb: 1 }} />
          <Typography variant="h6">Nenhuma compra realizada ainda</Typography>
          <Typography variant="body2">Quando você finalizar uma compra, ela aparece aqui.</Typography>
        </Box>
      ) : (
        <Stack spacing={2.5}>
          {purchases.map((p) => {
            const totalItems = p.items.reduce((sum, i) => sum + i.quantity, 0);
            return (
              <Paper key={p.id} variant="outlined" sx={{ p: 3, borderColor: 'divider' }}>
                <Stack
                  direction={{ xs: 'column', sm: 'row' }}
                  justifyContent="space-between"
                  alignItems={{ xs: 'flex-start', sm: 'center' }}
                  spacing={1}
                  sx={{ mb: 1.5 }}
                >
                  <Box>
                    <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                      Compra #{p.id}
                    </Typography>
                    <Stack direction="row" alignItems="center" spacing={0.5} sx={{ color: 'text.secondary' }}>
                      <CalendarTodayRoundedIcon sx={{ fontSize: 14 }} />
                      <Typography variant="caption">
                        {new Date(p.createdAt).toLocaleString('pt-BR')}
                      </Typography>
                    </Stack>
                  </Box>
                  <Box sx={{ textAlign: { sm: 'right' } }}>
                    <Chip
                      size="small"
                      label={`${totalItems} ${totalItems === 1 ? 'item' : 'itens'}`}
                      sx={{ mb: 0.5 }}
                    />
                    <Typography variant="h6" color="primary.main" sx={{ fontWeight: 800 }}>
                      {formatCents(p.totalCents)}
                    </Typography>
                  </Box>
                </Stack>

                <Divider sx={{ mb: 1.5 }} />

                <Stack spacing={1}>
                  {p.items.map((i) => (
                    <Stack key={i.productId} direction="row" alignItems="center" spacing={1.5}>
                      <Avatar
                        variant="rounded"
                        sx={{
                          width: 32,
                          height: 32,
                          fontSize: 14,
                          bgcolor: primarySoft,
                          color: 'primary.dark',
                          fontWeight: 800,
                        }}
                      >
                        {i.quantity}
                      </Avatar>
                      <Typography variant="body2" sx={{ flexGrow: 1 }}>
                        {i.name}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        {formatCents(i.subtotalCents)}
                      </Typography>
                    </Stack>
                  ))}
                </Stack>
              </Paper>
            );
          })}
        </Stack>
      )}
    </Container>
  );
}
