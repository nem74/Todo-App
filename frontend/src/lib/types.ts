export type User = { id: string; email: string };

export type ListSummary = {
  id: string;
  name: string;
  createdAt: string;
  openCount: number;
  totalCount: number;
};

export type Item = {
  id: string;
  text: string;
  done: boolean;
  dueDate: string | null;
  listId: string;
  createdAt: string;
};

export type ListDetail = {
  id: string;
  name: string;
  openCount: number;
  totalCount: number;
  items: Item[];
};