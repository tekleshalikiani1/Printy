// Mirrors the order_transitions table (ARCHITECTURE.md §5).
export type OrderStatus =
  | 'pending_payment'
  | 'paid'
  | 'in_production'
  | 'ready'
  | 'shipped'
  | 'delivered'
  | 'completed'
  | 'disputed'
  | 'cancelled'
  | 'refunded'

export type Actor = 'customer' | 'company' | 'admin' | 'system'

export const transitions: Record<OrderStatus, Partial<Record<OrderStatus, Actor[]>>> = {
  // paid only via a verified provider webhook (system) or an admin recording an offline payment.
  pending_payment: { paid: ['system', 'admin'], cancelled: ['customer', 'system', 'admin'] },
  paid: { in_production: ['company'], refunded: ['company', 'customer', 'system', 'admin'] },
  in_production: { ready: ['company'] },
  ready: { shipped: ['company'] },
  shipped: { delivered: ['company', 'customer'], completed: ['customer', 'system'], disputed: ['customer'] },
  delivered: { completed: ['customer', 'system'], disputed: ['customer'] },
  disputed: { completed: ['admin'], refunded: ['admin'] },
  completed: {},
  cancelled: {},
  refunded: {},
}

export function canTransition(from: OrderStatus, to: OrderStatus, actor: Actor): boolean {
  return transitions[from][to]?.includes(actor) ?? false
}

export function nextStatuses(from: OrderStatus, actor: Actor): OrderStatus[] {
  return (Object.keys(transitions[from]) as OrderStatus[]).filter((to) => canTransition(from, to, actor))
}

export const closedStatuses: OrderStatus[] = ['completed', 'cancelled', 'refunded']
