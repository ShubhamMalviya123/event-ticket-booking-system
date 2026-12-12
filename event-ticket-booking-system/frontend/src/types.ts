export type User = { id: string; name: string; email: string; role: 'USER' | 'ADMIN' };
export type EventItem = {
  id: string; eventCode: string; name: string; venue: string; category: string;
  startsAt: string; ticketPrice: string | number; seatsAvailable: number;
};
export type Booking = {
  id: string; tickets: number; totalPrice: string | number; status: 'CONFIRMED' | 'CANCELLED';
  bookedAt: string; event: EventItem;
};
