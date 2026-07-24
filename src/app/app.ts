import { CurrencyPipe, DecimalPipe, PercentPipe } from '@angular/common';
import { Component, computed, effect, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

type Section = 'resumen' | 'pedidos' | 'inventario' | 'clientes';
type OrderStatus = 'Nuevo' | 'En proceso' | 'Entregado' | 'Pausado';

interface SectionOption {
  id: Section;
  label: string;
  hint: string;
}

interface Order {
  id: number;
  client: string;
  service: string;
  owner: string;
  amount: number;
  status: OrderStatus;
  due: string;
}

interface Product {
  id: number;
  name: string;
  category: string;
  stock: number;
  min: number;
  cost: number;
}

interface Client {
  id: number;
  name: string;
  contact: string;
  segment: string;
  lastOrder: string;
  active: boolean;
}

interface OrderDraft {
  client: string;
  service: string;
  owner: string;
  amount: number;
  status: OrderStatus;
  due: string;
}

interface ProductDraft {
  name: string;
  category: string;
  stock: number;
  min: number;
  cost: number;
}

interface ClientDraft {
  name: string;
  contact: string;
  segment: string;
}

const initialOrders: Order[] = [
  {
    id: 1001,
    client: 'Mercado Norte',
    service: 'Reposicion semanal',
    owner: 'Ana Torres',
    amount: 4200,
    status: 'En proceso',
    due: '2026-07-29',
  },
  {
    id: 1002,
    client: 'Clinica Rivera',
    service: 'Mantenimiento integral',
    owner: 'Luis Vega',
    amount: 8700,
    status: 'Nuevo',
    due: '2026-08-02',
  },
  {
    id: 1003,
    client: 'Colegio Alameda',
    service: 'Entrega de equipos',
    owner: 'Marta Diaz',
    amount: 13200,
    status: 'Pausado',
    due: '2026-07-26',
  },
  {
    id: 1004,
    client: 'Hotel Pacifico',
    service: 'Renovacion de contrato',
    owner: 'Diego Rojas',
    amount: 6400,
    status: 'Entregado',
    due: '2026-07-22',
  },
];

const initialProducts: Product[] = [
  { id: 2001, name: 'Kit de instalacion', category: 'Operaciones', stock: 42, min: 18, cost: 95 },
  { id: 2002, name: 'Sensores ambientales', category: 'Tecnologia', stock: 11, min: 14, cost: 220 },
  { id: 2003, name: 'Uniformes tecnicos', category: 'Campo', stock: 28, min: 12, cost: 75 },
  { id: 2004, name: 'Licencias premium', category: 'Software', stock: 7, min: 10, cost: 310 },
];

const initialClients: Client[] = [
  {
    id: 3001,
    name: 'Mercado Norte',
    contact: 'compras@mercadonorte.pe',
    segment: 'Retail',
    lastOrder: '2026-07-18',
    active: true,
  },
  {
    id: 3002,
    name: 'Clinica Rivera',
    contact: 'ops@rivera.pe',
    segment: 'Salud',
    lastOrder: '2026-07-20',
    active: true,
  },
  {
    id: 3003,
    name: 'Colegio Alameda',
    contact: 'admin@alameda.edu',
    segment: 'Educacion',
    lastOrder: '2026-07-12',
    active: false,
  },
];

@Component({
  selector: 'app-root',
  imports: [FormsModule, CurrencyPipe, DecimalPipe, PercentPipe],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  readonly sections: SectionOption[] = [
    { id: 'resumen', label: 'Resumen', hint: 'Indicadores clave' },
    { id: 'pedidos', label: 'Pedidos', hint: 'Gestion comercial' },
    { id: 'inventario', label: 'Inventario', hint: 'Stock y costos' },
    { id: 'clientes', label: 'Clientes', hint: 'Cartera activa' },
  ];

  readonly statuses: OrderStatus[] = ['Nuevo', 'En proceso', 'Entregado', 'Pausado'];
  readonly activeSection = signal<Section>('resumen');
  readonly searchTerm = signal('');
  readonly statusFilter = signal<OrderStatus | 'Todos'>('Todos');
  readonly compactMode = signal(false);

  readonly orders = signal<Order[]>(this.load<Order[]>('orders', initialOrders));
  readonly products = signal<Product[]>(this.load<Product[]>('products', initialProducts));
  readonly clients = signal<Client[]>(this.load<Client[]>('clients', initialClients));

  orderDraft: OrderDraft = this.emptyOrderDraft();
  productDraft: ProductDraft = this.emptyProductDraft();
  clientDraft: ClientDraft = this.emptyClientDraft();

  readonly filteredOrders = computed(() => {
    const query = this.searchTerm().trim().toLowerCase();
    const status = this.statusFilter();

    return this.orders().filter((order) => {
      const matchesQuery =
        !query ||
        [order.client, order.service, order.owner, order.status].some((value) =>
          value.toLowerCase().includes(query),
        );
      const matchesStatus = status === 'Todos' || order.status === status;

      return matchesQuery && matchesStatus;
    });
  });

  readonly totalRevenue = computed(() =>
    this.orders().reduce((total, order) => total + order.amount, 0),
  );

  readonly activeOrders = computed(
    () => this.orders().filter((order) => order.status !== 'Entregado').length,
  );

  readonly deliveredOrders = computed(
    () => this.orders().filter((order) => order.status === 'Entregado').length,
  );

  readonly lowStockProducts = computed(() =>
    this.products().filter((product) => product.stock <= product.min),
  );

  readonly inventoryValue = computed(() =>
    this.products().reduce((total, product) => total + product.stock * product.cost, 0),
  );

  readonly activeClients = computed(() => this.clients().filter((client) => client.active).length);

  readonly deliveryRate = computed(() => {
    const total = this.orders().length;
    return total === 0 ? 0 : this.deliveredOrders() / total;
  });

  readonly stockHealth = computed(() => {
    const total = this.products().length;
    return total === 0 ? 1 : (total - this.lowStockProducts().length) / total;
  });

  readonly statusSummary = computed(() =>
    this.statuses.map((status) => ({
      status,
      count: this.orders().filter((order) => order.status === status).length,
      amount: this.orders()
        .filter((order) => order.status === status)
        .reduce((total, order) => total + order.amount, 0),
      percent: this.orders().length
        ? (this.orders().filter((order) => order.status === status).length / this.orders().length) * 100
        : 0,
    })),
  );

  readonly upcomingOrders = computed(() =>
    [...this.orders()]
      .filter((order) => order.status !== 'Entregado')
      .sort((a, b) => a.due.localeCompare(b.due))
      .slice(0, 3),
  );

  readonly topProducts = computed(() =>
    [...this.products()]
      .sort((a, b) => b.stock * b.cost - a.stock * a.cost)
      .slice(0, 3),
  );

  readonly urgencyScore = computed(() => {
    const openWeight = this.activeOrders() * 12;
    const stockWeight = this.lowStockProducts().length * 18;
    return Math.min(100, openWeight + stockWeight + 20);
  });

  readonly nextActions = computed(() => [
    {
      label: 'Pedidos abiertos',
      value: this.activeOrders(),
      detail: 'requieren seguimiento',
    },
    {
      label: 'Alertas de stock',
      value: this.lowStockProducts().length,
      detail: 'productos bajo minimo',
    },
    {
      label: 'Clientes activos',
      value: this.activeClients(),
      detail: 'con cuenta habilitada',
    },
  ]);

  constructor() {
    effect(() => this.save('orders', this.orders()));
    effect(() => this.save('products', this.products()));
    effect(() => this.save('clients', this.clients()));
  }

  setSection(section: Section): void {
    this.activeSection.set(section);
  }

  setCompactMode(enabled: boolean): void {
    this.compactMode.set(enabled);
  }

  updateSearch(value: string): void {
    this.searchTerm.set(value);
  }

  updateStatusFilter(value: string): void {
    this.statusFilter.set(value as OrderStatus | 'Todos');
  }

  addOrder(): void {
    const draft = this.orderDraft;

    if (!draft.client.trim() || !draft.service.trim() || draft.amount <= 0) {
      return;
    }

    this.orders.update((orders) => [
      {
        id: this.nextId(orders),
        client: draft.client.trim(),
        service: draft.service.trim(),
        owner: draft.owner.trim() || 'Sin asignar',
        amount: Number(draft.amount),
        status: draft.status,
        due: draft.due,
      },
      ...orders,
    ]);
    this.orderDraft = this.emptyOrderDraft();
  }

  changeOrderStatus(orderId: number, status: string): void {
    this.orders.update((orders) =>
      orders.map((order) =>
        order.id === orderId ? { ...order, status: status as OrderStatus } : order,
      ),
    );
  }

  removeOrder(orderId: number): void {
    this.orders.update((orders) => orders.filter((order) => order.id !== orderId));
  }

  addProduct(): void {
    const draft = this.productDraft;

    if (!draft.name.trim() || draft.stock < 0 || draft.min < 0 || draft.cost <= 0) {
      return;
    }

    this.products.update((products) => [
      {
        id: this.nextId(products),
        name: draft.name.trim(),
        category: draft.category.trim() || 'General',
        stock: Number(draft.stock),
        min: Number(draft.min),
        cost: Number(draft.cost),
      },
      ...products,
    ]);
    this.productDraft = this.emptyProductDraft();
  }

  adjustStock(productId: number, amount: number): void {
    this.products.update((products) =>
      products.map((product) =>
        product.id === productId
          ? { ...product, stock: Math.max(0, product.stock + amount) }
          : product,
      ),
    );
  }

  removeProduct(productId: number): void {
    this.products.update((products) => products.filter((product) => product.id !== productId));
  }

  stockLevel(product: Product): number {
    const reference = Math.max(product.min * 2, product.stock, 1);
    return Math.min(100, Math.round((product.stock / reference) * 100));
  }

  addClient(): void {
    const draft = this.clientDraft;

    if (!draft.name.trim() || !draft.contact.trim()) {
      return;
    }

    this.clients.update((clients) => [
      {
        id: this.nextId(clients),
        name: draft.name.trim(),
        contact: draft.contact.trim(),
        segment: draft.segment.trim() || 'General',
        lastOrder: new Date().toISOString().slice(0, 10),
        active: true,
      },
      ...clients,
    ]);
    this.clientDraft = this.emptyClientDraft();
  }

  toggleClient(clientId: number): void {
    this.clients.update((clients) =>
      clients.map((client) =>
        client.id === clientId ? { ...client, active: !client.active } : client,
      ),
    );
  }

  removeClient(clientId: number): void {
    this.clients.update((clients) => clients.filter((client) => client.id !== clientId));
  }

  resetData(): void {
    this.orders.set(initialOrders);
    this.products.set(initialProducts);
    this.clients.set(initialClients);
    this.searchTerm.set('');
    this.statusFilter.set('Todos');
  }

  trackById(_: number, item: { id: number }): number {
    return item.id;
  }

  private emptyOrderDraft(): OrderDraft {
    return {
      client: '',
      service: '',
      owner: '',
      amount: 0,
      status: 'Nuevo',
      due: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
    };
  }

  private emptyProductDraft(): ProductDraft {
    return {
      name: '',
      category: '',
      stock: 0,
      min: 0,
      cost: 0,
    };
  }

  private emptyClientDraft(): ClientDraft {
    return {
      name: '',
      contact: '',
      segment: '',
    };
  }

  private nextId(items: { id: number }[]): number {
    const highestId = items.reduce((highest, item) => Math.max(highest, item.id), 0);
    return highestId + 1;
  }

  private load<T>(key: string, fallback: T): T {
    if (typeof localStorage === 'undefined') {
      return fallback;
    }

    const rawValue = localStorage.getItem(`sistema-web-angular:${key}`);

    if (!rawValue) {
      return fallback;
    }

    try {
      return JSON.parse(rawValue) as T;
    } catch {
      return fallback;
    }
  }

  private save<T>(key: string, value: T): void {
    if (typeof localStorage === 'undefined') {
      return;
    }

    localStorage.setItem(`sistema-web-angular:${key}`, JSON.stringify(value));
  }
}
