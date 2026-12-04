import React from 'react';
import { BookingStatus, VenueStatus } from '../types';
import { formatStatusLabel } from '../utils/format';

interface StatusChipProps {
  status: BookingStatus | VenueStatus | 'sample';
  label?: string;
}

export const StatusChip: React.FC<StatusChipProps> = ({ status, label }) => {
  const text =
    label ?? (status === 'sample' ? 'Sample listing' : formatStatusLabel(status));

  return <span className={`chip chip--${status}`}>{text}</span>;
};
