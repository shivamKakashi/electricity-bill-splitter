export const roomsInUse = (floor) => floor.rooms.filter((r) => r.inUse).length;

export const roomSummary = (property) => {
  const total = property.floors.reduce((n, f) => n + f.rooms.length, 0);
  const inUse = property.floors.reduce((n, f) => n + roomsInUse(f), 0);
  const floors = property.floors.length;
  return `${floors} floor${floors === 1 ? "" : "s"} · ${inUse} of ${total} rooms in use`;
};

export const shareUrl = (token) => `${window.location.origin}/s/${token}`;

// Floors of a saved bill that someone pays for, and how many of them have paid.
export const paymentStatus = (bill) => {
  const payers = bill.floors.filter((f) => f.share > 0);
  const paid = payers.filter((f) => f.paidAt);
  const unpaidAmount = payers.filter((f) => !f.paidAt).reduce((n, f) => n + f.share, 0);
  return { payers, paid, unpaidAmount };
};

export const floorLabel = (floor) =>
  floor.tenantName ? `${floor.name} · ${floor.tenantName}` : floor.name;
