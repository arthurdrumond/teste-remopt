import Link from 'next/link';
import { useRouter } from 'next/router';
import { AppBar, Toolbar, Typography, Button, Box, Badge, Avatar } from '@mui/material';
import StorefrontRoundedIcon from '@mui/icons-material/StorefrontRounded';
import ShoppingCartRoundedIcon from '@mui/icons-material/ShoppingCartRounded';
import ReceiptLongRoundedIcon from '@mui/icons-material/ReceiptLongRounded';
import { useCart } from '../hooks/useCart';

export default function Navbar() {
  const { count } = useCart();
  const router = useRouter();
  const isActive = (href: string) => router.pathname === href;

  return (
    <AppBar position="sticky" elevation={0}>
      <Toolbar sx={{ gap: { xs: 1, sm: 2 } }}>
        <Avatar
          variant="rounded"
          sx={{ bgcolor: 'primary.main', width: 40, height: 40, borderRadius: 2.5 }}
        >
          <StorefrontRoundedIcon fontSize="small" />
        </Avatar>
        <Typography variant="h6" sx={{ flexGrow: 1, fontWeight: 800, letterSpacing: '-0.01em' }}>
          Mini Mercado
        </Typography>

        <Button
          component={Link}
          href="/"
          startIcon={<ShoppingCartRoundedIcon />}
          variant={isActive('/') ? 'contained' : 'text'}
          color={isActive('/') ? 'primary' : 'inherit'}
          sx={{ '& .MuiButton-startIcon': { mr: { xs: 0, sm: 0.5 } } }}
        >
          <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>
            Produtos
          </Box>
        </Button>
        <Button
          component={Link}
          href="/purchases"
          startIcon={<ReceiptLongRoundedIcon />}
          variant={isActive('/purchases') ? 'contained' : 'text'}
          color={isActive('/purchases') ? 'primary' : 'inherit'}
          sx={{ '& .MuiButton-startIcon': { mr: { xs: 0, sm: 0.5 } } }}
        >
          <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>
            Histórico
          </Box>
        </Button>

        <Badge badgeContent={count} color="secondary" sx={{ ml: { xs: 0.5, sm: 1 } }}>
          <ShoppingCartRoundedIcon sx={{ color: 'text.secondary' }} />
        </Badge>
      </Toolbar>
    </AppBar>
  );
}
