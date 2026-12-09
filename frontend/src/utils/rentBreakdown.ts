import type { RoomInfo } from '@/types';

export interface RentBreakdownSummary {
  baseRent: number;
  deposit: number | null;
  maintenanceFee: number | null;
  utilitiesFee: number | null;
  internetFee: number | null;
  otherCharges: number | null;
  estimatedMonthlyTotal: number;
  initialMoveInTotal: number;
  unknownRecurringItems: string[];
  hasUnknownCharges: boolean;
}

/**
 * Computes transparent monthly and initial move-in totals from owner-supplied fees.
 * Never fabricates unknown charges — explicitly tracks which items were not provided.
 */
export function calculateRentBreakdown(room?: Partial<RoomInfo> | null): RentBreakdownSummary {
  const baseRent = Number(room?.rentPerPerson ?? 0);
  const deposit = room?.deposit != null && room.deposit >= 0 ? Number(room.deposit) : null;
  const maintenanceFee =
    room?.maintenanceFee != null && room.maintenanceFee >= 0
      ? Number(room.maintenanceFee)
      : null;
  const utilitiesFee =
    room?.utilitiesFee != null && room.utilitiesFee >= 0 ? Number(room.utilitiesFee) : null;
  const internetFee =
    room?.internetFee != null && room.internetFee >= 0 ? Number(room.internetFee) : null;
  const otherCharges =
    room?.otherCharges != null && room.otherCharges >= 0 ? Number(room.otherCharges) : null;

  const unknownRecurringItems: string[] = [];
  if (maintenanceFee === null) unknownRecurringItems.push('Society maintenance');
  if (utilitiesFee === null) unknownRecurringItems.push('Electricity & water utilities');
  if (internetFee === null) unknownRecurringItems.push('Wi-Fi / Internet');
  if (deposit === null) unknownRecurringItems.push('Security deposit');

  const estimatedMonthlyTotal =
    baseRent + (maintenanceFee ?? 0) + (utilitiesFee ?? 0) + (internetFee ?? 0) + (otherCharges ?? 0);
  const initialMoveInTotal = estimatedMonthlyTotal + (deposit ?? 0);

  return {
    baseRent,
    deposit,
    maintenanceFee,
    utilitiesFee,
    internetFee,
    otherCharges,
    estimatedMonthlyTotal,
    initialMoveInTotal,
    unknownRecurringItems,
    hasUnknownCharges: unknownRecurringItems.length > 0,
  };
}
