import type { Booking, EventItem, User } from './types';

const API = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';
let token = localStorage.getItem('gather_token');

export function setToken(value: string | null) {
  token = value;
  if (value) localStorage.setItem('gather_token', value);
  else localStorage.removeItem('gather_token');
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers
    }
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || 'Something went wrong.');
  return data as T;
}

export const api = {
  register: (body: { name: string; email: string; password: string }) =>
    request<{ user: User }>('/auth/register', { method: 'POST', body: JSON.stringify(body) }),
  login: (body: { email: string; password: string }) =>
    request<{ token: string; user: User }>('/auth/login', { method: 'POST', body: JSON.stringify(body) }),
  events: (query = '') => request<{ events: EventItem[] }>(`/events${query ? `/search?${query}` : ''}`),
  book: (id: string, tickets: number) => request<{ booking: Booking }>(`/events/${id}/book`, { method: 'POST', body: JSON.stringify({ tickets }) }),
  myBookings: () => request<{ bookings: Booking[] }>('/bookings/me'),
  cancel: (id: string) => request<{ booking: Booking }>(`/bookings/${id}/cancel`, { method: 'POST' }),
  createEvent: (body: Partial<EventItem>) => request('/events', { method: 'POST', body: JSON.stringify(body) }),
  updateEvent: (id: string, body: Partial<EventItem>) => request(`/events/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  deleteEvent: (id: string) => request(`/events/${id}`, { method: 'DELETE' }),
  addSeats: (id: string, seats: number) => request(`/events/${id}/add-seats`, { method: 'POST', body: JSON.stringify({ seats }) })
};
