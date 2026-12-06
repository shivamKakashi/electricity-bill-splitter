const num = (value) => Number(value) || 0;
const sum = (values) => values.reduce((a, b) => a + b, 0);

export function canSplit(bill) {
  return num(bill.energyCharges) > 0 && num(bill.netBilledUnits) > 0 && num(bill.payableAmount) > 0;
}

// Splits the bill between the floors. Each floor is { id, units, roomsInUse }.
// - Each occupied floor pays its own meter's units at the bill's energy rate.
//   A floor with no rooms in use is empty: it pays nothing, and any units its
//   meter shows are left for the shared water pump.
// - Units the main meter billed that no occupied floor's meter recorded are
//   the shared water pump, split equally between occupied floors, after first
//   using up any units carried in.
// - When the floor meters add up to more than the main meter, there is no
//   water this month and the extra units are carried to the next bill.
// - Taxes and fixed charges, and any amount above what's payable (given back
//   as a discount), are split by the number of rooms in use on each floor.
export function splitBill(bill, floors, carryInUnits) {
  const units = num(bill.netBilledUnits);
  const energy = num(bill.energyCharges);
  const rate = energy / units;

  const occupied = floors.filter((f) => num(f.roomsInUse) > 0);
  const floorUnits = (f) => (num(f.roomsInUse) > 0 ? Math.max(num(f.units), 0) : 0);
  const floorTotal = sum(floors.map(floorUnits));
  const roomsInUse = sum(occupied.map((f) => num(f.roomsInUse)));
  const carryIn = Math.max(num(carryInUnits), 0);

  const unmetered = Math.max(units - floorTotal, 0);
  const carryUsed = Math.min(carryIn, unmetered);
  const waterUnits = unmetered - carryUsed;
  const newExtraUnits = Math.max(floorTotal - units, 0);
  const carryOutUnits = carryIn - carryUsed + newExtraUnits;

  const taxes =
    num(bill.demandCharges) +
    num(bill.electricityDuty) +
    num(bill.excessDemandPenalty) +
    num(bill.fppaSurcharge) +
    num(bill.otherCharges);

  const waterShare = occupied.length ? (waterUnits * rate) / occupied.length : 0;

  // Compared with what the bill itself charges, so carried units don't count as overcharge.
  const overcharge = Math.max(energy + taxes - num(bill.payableAmount), 0);

  const floorsOut = floors.map((f) => {
    const isOccupied = num(f.roomsInUse) > 0;
    const weight = isOccupied && roomsInUse ? num(f.roomsInUse) / roomsInUse : 0;
    const energyCost = floorUnits(f) * rate;
    const taxShare = taxes * weight;
    const discount = overcharge * weight;
    const water = isOccupied ? waterShare : 0;
    return {
      id: f.id,
      occupied: isOccupied,
      units: floorUnits(f),
      roomsInUse: num(f.roomsInUse),
      weight,
      energyCost,
      waterShare: water,
      taxShare,
      discount,
      share: isOccupied ? energyCost + water + taxShare - discount : 0,
    };
  });

  return {
    rate,
    taxes,
    floorTotal,
    roomsInUse,
    occupiedCount: occupied.length,
    carryIn,
    carryUsed,
    waterUnits,
    newExtraUnits,
    carryOutUnits,
    overcharge,
    floors: floorsOut,
    totalShares: sum(floorsOut.map((f) => f.share)),
  };
}
