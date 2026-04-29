export const formatTimestamp = (isoString: string | null) => {
  if (!isoString) {
    return 'Waiting';
  }

  const timestamp = new Date(isoString);

  if (Number.isNaN(timestamp.getTime())) {
    return 'Waiting';
  }

  return timestamp.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
};

export const getFreshnessState = (updatedAt: string | null, staleAfterMs: number) => {
  if (!updatedAt) {
    return 'waiting' as const;
  }

  const age = Date.now() - new Date(updatedAt).getTime();
  return age > staleAfterMs ? ('stale' as const) : ('live' as const);
};
