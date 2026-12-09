import type { SvgIconProps } from '@mui/material';
import GrainRoundedIcon from '@mui/icons-material/GrainRounded';
import LocalDrinkRoundedIcon from '@mui/icons-material/LocalDrinkRounded';
import BreakfastDiningRoundedIcon from '@mui/icons-material/BreakfastDiningRounded';
import BakeryDiningRoundedIcon from '@mui/icons-material/BakeryDiningRounded';
import SoupKitchenRoundedIcon from '@mui/icons-material/SoupKitchenRounded';
import ShoppingBasketRoundedIcon from '@mui/icons-material/ShoppingBasketRounded';
import type { ComponentType } from 'react';
import type { Category } from '../lib/types';

const ICONS: Record<Category, ComponentType<SvgIconProps>> = {
  graos: GrainRoundedIcon,
  bebidas: LocalDrinkRoundedIcon,
  matinais: BreakfastDiningRoundedIcon,
  padaria: BakeryDiningRoundedIcon,
  mercearia: SoupKitchenRoundedIcon,
};

export const CATEGORY_LABELS: Record<Category, string> = {
  graos: 'Grãos e massas',
  bebidas: 'Bebidas',
  matinais: 'Café da manhã',
  padaria: 'Padaria',
  mercearia: 'Mercearia',
};

export default function CategoryIcon({
  category,
  ...props
}: { category: Category | undefined } & SvgIconProps) {
  const Icon = (category && ICONS[category]) ?? ShoppingBasketRoundedIcon;
  return <Icon {...props} />;
}
