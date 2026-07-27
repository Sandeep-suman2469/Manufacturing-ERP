import React from 'react';

export default function StatusBadge({ status }) {
  if (!status) return null;

  const s = String(status).toLowerCase();

  let colorClass = 'badge-draft';
  if (s.includes('approved') || s.includes('passed') || s.includes('active')) {
    colorClass = 'badge-approved';
  } else if (s.includes('production') || s.includes('manufacturing') || s.includes('assembly') || s.includes('packaging')) {
    colorClass = 'badge-in-production';
  } else if (s.includes('ready')) {
    colorClass = 'badge-ready';
  } else if (s.includes('dispatch') || s.includes('shipped')) {
    colorClass = 'badge-dispatched';
  } else if (s.includes('deliver') || s.includes('completed')) {
    colorClass = 'badge-delivered';
  } else if (s.includes('failed') || s.includes('shortage') || s.includes('cancelled') || s.includes('inactive')) {
    colorClass = 'badge-danger';
  }

  return (
    <span className={`badge ${colorClass}`}>
      {status}
    </span>
  );
}
